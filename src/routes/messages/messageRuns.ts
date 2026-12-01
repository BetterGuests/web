import type { ChatMessage } from '#lib/api/messages.ts';
import { sameDay } from './messageTime.ts';

type RunMember = Pick<ChatMessage, 'senderRole' | 'createdAt'> & { readonly removed?: boolean };

type Leaving = ReadonlyMap<string, boolean>;

type Identified = RunMember & { readonly id: string };

export function endsRun(messages: readonly RunMember[], index: number): boolean {
	const current = messages[index];
	if (!current) return false;
	const next = messages[index + 1];
	if (!next || next.removed) return true;
	return next.senderRole !== current.senderRole || !sameDay(current.createdAt, next.createdAt);
}

function settled(messages: readonly Identified[], leaving: Leaving): Identified[] {
	return messages.flatMap((message) => {
		const leavesNote = leaving.get(message.id);
		if (leavesNote === undefined) return [message];
		return leavesNote ? [{ ...message, removed: true }] : [];
	});
}

export function runEndIds(messages: readonly Identified[], leaving: Leaving): Set<string> {
	const after = settled(messages, leaving);
	const staying = after.filter(
		(message, index) => !leaving.has(message.id) && endsRun(after, index)
	);
	const departing = messages.filter(
		(message, index) => leaving.has(message.id) && endsRun(messages, index)
	);
	return new Set([...staying, ...departing].map((message) => message.id));
}

export function dayRemains(
	messages: readonly Identified[],
	leaving: Leaving,
	createdAt: string
): boolean {
	return settled(messages, leaving).some((message) => sameDay(message.createdAt, createdAt));
}
