import type { ChatMessage, MessageRole, Reaction } from '#lib/api/messages.ts';

export type DeliveryStatus = 'sending' | 'failed';

export interface ThreadMessage extends ChatMessage {
	readonly status?: DeliveryStatus;
	readonly failure?: string;
	readonly removed?: boolean;
}

export interface ReactionGroup {
	readonly emoji: string;
	readonly count: number;
	readonly mine: boolean;
}

const MINUTE = 1;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const RETRY_BASE_MS = 1000;
const RETRY_MAX_MS = 8000;
export const MAX_SEND_ATTEMPTS = 4;

const TOO_MANY_REQUESTS = 429;
const REQUEST_TIMEOUT = 408;
const SERVER_ERROR = 500;
const BAD_REQUEST = 400;
const UNPROCESSABLE = 422;
const NOT_FOUND = 404;

function isPending(message: ThreadMessage): boolean {
	return message.status !== undefined;
}

function byTime(a: ThreadMessage, b: ThreadMessage): number {
	return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
}

function ordered(messages: ThreadMessage[]): ThreadMessage[] {
	const confirmed = messages.filter((message) => !isPending(message)).sort(byTime);
	const pending = messages.filter(isPending);
	return [...confirmed, ...pending];
}

function keepingPhoto(known: ThreadMessage | undefined, fresh: ThreadMessage): ThreadMessage {
	if (!known?.imageUrl || !fresh.imageUrl) return fresh;
	return { ...fresh, imageUrl: known.imageUrl };
}

export function mergeMessages(
	current: readonly ThreadMessage[],
	incoming: readonly ThreadMessage[]
): ThreadMessage[] {
	const byId = new Map(current.map((message) => [message.id, message]));
	for (const message of incoming) {
		const known = byId.get(message.id);
		if (known && !isPending(known) && isPending(message)) continue;
		byId.set(message.id, keepingPhoto(known, message));
	}
	return ordered([...byId.values()]);
}

export function reconcileLatest(
	current: readonly ThreadMessage[],
	latest: readonly ChatMessage[],
	hasMore: boolean
): ThreadMessage[] {
	const oldestLatest = latest[0]?.createdAt;
	const kept = current.filter((message) => {
		if (isPending(message)) return !latest.some((fresh) => fresh.id === message.id);
		if (!hasMore || !oldestLatest) return false;
		return message.createdAt < oldestLatest;
	});
	const byId = new Map(current.map((message) => [message.id, message]));
	return mergeMessages(
		kept,
		latest.map((fresh) => keepingPhoto(byId.get(fresh.id), fresh))
	);
}

export function withoutMessage(
	current: readonly ThreadMessage[],
	messageId: string
): ThreadMessage[] {
	return current.filter((message) => message.id !== messageId);
}

export function withRemovalNote(
	current: readonly ThreadMessage[],
	messageId: string
): ThreadMessage[] {
	return current.map((message) =>
		message.id === messageId
			? { ...message, body: '', reactions: [], replyTo: undefined, removed: true }
			: message
	);
}

export function withReactions(
	current: readonly ThreadMessage[],
	messageId: string,
	reactions: readonly Reaction[]
): ThreadMessage[] {
	return current.map((message) => (message.id === messageId ? { ...message, reactions } : message));
}

export function withStatus(
	current: readonly ThreadMessage[],
	messageId: string,
	status: DeliveryStatus,
	failure?: string
): ThreadMessage[] {
	return current.map((message) =>
		message.id === messageId ? { ...message, status, failure } : message
	);
}

export function toggledLocally(
	reactions: readonly Reaction[],
	emoji: string,
	role: MessageRole
): Reaction[] {
	const mine = reactions.some((reaction) => reaction.emoji === emoji && reaction.role === role);
	if (mine)
		return reactions.filter((reaction) => !(reaction.emoji === emoji && reaction.role === role));
	return [...reactions, { emoji, role }];
}

export function groupReactions(
	reactions: readonly Reaction[],
	viewer: MessageRole
): ReactionGroup[] {
	const groups = new Map<string, { count: number; mine: boolean }>();
	for (const reaction of reactions) {
		const group = groups.get(reaction.emoji) ?? { count: 0, mine: false };
		group.count += 1;
		group.mine ||= reaction.role === viewer;
		groups.set(reaction.emoji, group);
	}
	return [...groups].map(([emoji, group]) => ({ emoji, ...group }));
}

export function isRefusedContent(status: number): boolean {
	return status === UNPROCESSABLE;
}

export function isRetryable(status: number): boolean {
	return (
		status === 0 ||
		status === REQUEST_TIMEOUT ||
		status === TOO_MANY_REQUESTS ||
		status >= SERVER_ERROR
	);
}

export function isMissingConversation(status: number): boolean {
	return status === BAD_REQUEST || status === NOT_FOUND;
}

export function retryDelay(attempt: number): number {
	return Math.min(RETRY_MAX_MS, RETRY_BASE_MS * 2 ** Math.max(0, attempt - 1));
}

export function replyTimeLabel(minutes: number | undefined): string {
	if (!minutes || minutes <= 0) return '';
	if (minutes <= 5) return 'within a few minutes';
	if (minutes < HOUR) return `within ${Math.ceil(minutes / 5) * 5} minutes`;
	if (minutes <= HOUR) return 'within an hour';
	if (minutes < 6 * HOUR) return 'within a few hours';
	if (minutes < DAY) return 'within a day';
	return 'in a day or more';
}
