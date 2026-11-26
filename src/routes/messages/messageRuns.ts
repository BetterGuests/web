import type { ChatMessage } from '#lib/api/messages.ts';
import { sameDay } from './messageTime.ts';

type RunMember = Pick<ChatMessage, 'senderRole' | 'createdAt'> & { readonly removed?: boolean };

export function endsRun(messages: readonly RunMember[], index: number): boolean {
	const current = messages[index];
	if (!current) return false;
	const next = messages[index + 1];
	if (!next || next.removed) return true;
	return next.senderRole !== current.senderRole || !sameDay(current.createdAt, next.createdAt);
}
