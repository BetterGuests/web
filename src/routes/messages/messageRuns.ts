import type { ChatMessage } from '#lib/api/messages.ts';
import { sameDay } from './messageTime.ts';

export function endsRun(messages: readonly ChatMessage[], index: number): boolean {
	const current = messages[index];
	if (!current) return false;
	const next = messages[index + 1];
	if (!next) return true;
	return next.senderRole !== current.senderRole || !sameDay(current.createdAt, next.createdAt);
}
