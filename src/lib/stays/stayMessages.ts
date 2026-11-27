import type { AutoMessageDraft, AutoMessageTrigger } from './autoMessages.ts';

export interface StayMoment {
	readonly key: 'check-in' | 'check-out';
	readonly title: string;
	readonly triggers: readonly AutoMessageTrigger[];
	readonly fallback: AutoMessageTrigger;
}

export const STAY_MOMENTS: readonly StayMoment[] = [
	{
		key: 'check-in',
		title: 'Check-in message',
		triggers: ['before_check_in', 'check_in_day'],
		fallback: 'before_check_in'
	},
	{
		key: 'check-out',
		title: 'Checkout message',
		triggers: ['check_out_eve', 'check_out_day'],
		fallback: 'check_out_eve'
	}
];

export function savedFor<Message extends { trigger: AutoMessageTrigger }>(
	moment: StayMoment,
	messages: readonly Message[]
): Message | undefined {
	return messages.find((message) => moment.triggers.includes(message.trigger));
}

export function startingDraft(
	moment: StayMoment,
	suggestions: readonly AutoMessageDraft[]
): AutoMessageDraft {
	const suggested = suggestions.find((suggestion) => suggestion.trigger === moment.fallback);
	return suggested
		? { ...suggested }
		: { name: moment.title, trigger: moment.fallback, body: '', private: true, enabled: true };
}
