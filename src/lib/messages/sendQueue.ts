import type { ChatMessage, OutgoingMessage } from '#lib/api/messages.ts';
import { isRefusedContent, isRetryable, type ThreadMessage } from './thread.ts';

export interface QueuedSend {
	readonly conversationId: string;
	readonly outgoing: OutgoingMessage;
	readonly message: ThreadMessage;
	readonly refused: boolean;
}

export type Delivery =
	| { readonly kind: 'sent'; readonly id: string; readonly message: ChatMessage }
	| { readonly kind: 'failed'; readonly id: string; readonly reason: string };

export interface SendQueueTransport {
	readonly upload: (conversationId: string, photo: Blob) => Promise<string>;
	readonly send: (conversationId: string, outgoing: OutgoingMessage) => Promise<ChatMessage>;
	readonly wait: (attempt: number) => Promise<void>;
}

type Listener = (delivery: Delivery) => void;

function statusOf(error: unknown): number {
	const status = (error as { status?: unknown } | null)?.status;
	return typeof status === 'number' ? status : 0;
}

function reasonOf(error: unknown): string {
	return error instanceof Error ? error.message : '';
}

export function createSendQueue(transport: SendQueueTransport) {
	const entries = new Map<string, QueuedSend>();
	const listeners = new Map<string, Set<Listener>>();
	const draining = new Set<string>();

	function announce(conversationId: string, delivery: Delivery) {
		for (const listener of listeners.get(conversationId) ?? []) listener(delivery);
	}

	function waiting(conversationId: string): QueuedSend[] {
		return [...entries.values()].filter((entry) => entry.conversationId === conversationId);
	}

	function nextToSend(conversationId: string): QueuedSend | undefined {
		return waiting(conversationId).find((entry) => entry.message.status === 'sending');
	}

	async function withUploadedPhoto(entry: QueuedSend): Promise<OutgoingMessage> {
		const { conversationId, outgoing } = entry;
		if (!outgoing.photo || outgoing.imageKey) return outgoing;
		const imageKey = await transport.upload(conversationId, outgoing.photo);
		const uploaded = { ...outgoing, imageKey };
		if (entries.has(outgoing.id)) entries.set(outgoing.id, { ...entry, outgoing: uploaded });
		return uploaded;
	}

	function fail(entry: QueuedSend, error: unknown) {
		const { id } = entry.outgoing;
		if (!entries.has(id)) return;
		const reason = reasonOf(error);
		entries.set(id, {
			...entry,
			refused: isRefusedContent(statusOf(error)),
			message: { ...entry.message, status: 'failed', failure: reason }
		});
		announce(entry.conversationId, { kind: 'failed', id, reason });
	}

	async function attemptSend(id: string): Promise<'done' | 'again'> {
		const entry = entries.get(id);
		if (!entry) return 'done';
		try {
			const outgoing = await withUploadedPhoto(entry);
			if (!entries.has(id)) return 'done';
			const message = await transport.send(entry.conversationId, outgoing);
			entries.delete(id);
			announce(entry.conversationId, { kind: 'sent', id, message });
		} catch (error) {
			if (isRetryable(statusOf(error))) return 'again';
			fail(entries.get(id) ?? entry, error);
		}
		return 'done';
	}

	async function drain(conversationId: string) {
		if (draining.has(conversationId)) return;
		draining.add(conversationId);
		let attempt = 1;
		for (let next = nextToSend(conversationId); next; next = nextToSend(conversationId)) {
			if ((await attemptSend(next.outgoing.id)) === 'done') {
				attempt = 1;
				continue;
			}
			await transport.wait(attempt);
			attempt += 1;
		}
		draining.delete(conversationId);
	}

	return {
		waiting,
		entry: (id: string) => entries.get(id),
		add(conversationId: string, outgoing: OutgoingMessage, message: ThreadMessage) {
			entries.set(outgoing.id, { conversationId, outgoing, message, refused: false });
			void drain(conversationId);
		},
		retry(id: string) {
			const entry = entries.get(id);
			if (!entry) return;
			const message = { ...entry.message, status: 'sending' as const, failure: undefined };
			entries.set(id, { ...entry, message, refused: false });
			void drain(entry.conversationId);
		},
		remove(id: string) {
			entries.delete(id);
		},
		subscribe(conversationId: string, listener: Listener): () => void {
			const set = listeners.get(conversationId) ?? new Set<Listener>();
			set.add(listener);
			listeners.set(conversationId, set);
			return () => {
				set.delete(listener);
			};
		}
	};
}
