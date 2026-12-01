export type AutoMessageTrigger =
	'booking_confirmed' | 'before_check_in' | 'check_in_day' | 'check_out_eve' | 'check_out_day';

export interface AutoMessageDraft {
	name: string;
	trigger: AutoMessageTrigger;
	body: string;
	private: boolean;
	enabled: boolean;
}

export const MAX_AUTO_MESSAGES = 10;
export const MAX_AUTO_MESSAGE_NAME = 60;
export const MAX_AUTO_MESSAGE_BODY = 2000;

export const TRIGGER_OPTIONS: readonly { value: AutoMessageTrigger; label: string }[] = [
	{ value: 'booking_confirmed', label: 'When a booking is confirmed' },
	{ value: 'before_check_in', label: '48 hours before check-in' },
	{ value: 'check_in_day', label: '8 AM on check-in day' },
	{ value: 'check_out_eve', label: '6 PM the day before checkout' },
	{ value: 'check_out_day', label: '3 hours before checkout' }
];

const ARRIVAL_FILL_INS = [
	{ token: '{entry_instructions}', label: 'How to get in', icon: 'door' },
	{ token: '{entry_code}', label: 'Entry code', icon: 'keypad' },
	{ token: '{wifi_name}', label: 'Wi-Fi name', icon: 'wifi' },
	{ token: '{wifi_password}', label: 'Wi-Fi password', icon: 'key' },
	{ token: '{checkout_instructions}', label: 'Checkout steps', icon: 'steps' }
] as const;

export const FILL_INS = [
	{ token: '{guest_name}', label: 'Guest name', icon: 'profile' },
	{ token: '{listing_title}', label: 'Listing name', icon: 'house' },
	{ token: '{check_in_time}', label: 'Check-in time', icon: 'checkin' },
	{ token: '{check_out_time}', label: 'Checkout time', icon: 'checkout' },
	...ARRIVAL_FILL_INS
] as const;

export type FillValues = Readonly<Record<(typeof FILL_INS)[number]['token'], string>>;

export function triggerLabel(trigger: AutoMessageTrigger): string {
	return TRIGGER_OPTIONS.find((option) => option.value === trigger)?.label ?? '';
}

export function parseTrigger(value: string): AutoMessageTrigger {
	return TRIGGER_OPTIONS.find((option) => option.value === value)?.value ?? 'before_check_in';
}

export const DOOR_CODE_TRIGGER: AutoMessageTrigger = 'before_check_in';

export function quotesEntryCode(body: string): boolean {
	return body.includes('{entry_code}');
}

export function usesArrivalDetails(body: string): boolean {
	return ARRIVAL_FILL_INS.some(({ token }) => body.includes(token));
}

export function isComplete(draft: AutoMessageDraft): boolean {
	return draft.name.trim() !== '' && draft.body.trim() !== '';
}

export function hasChanges(before: AutoMessageDraft, after: AutoMessageDraft): boolean {
	return (
		before.name !== after.name ||
		before.trigger !== after.trigger ||
		before.body !== after.body ||
		before.private !== after.private ||
		before.enabled !== after.enabled
	);
}

export function fillIn(template: string, values: FillValues): string {
	const known = FILL_INS.map(({ token }) => token);
	const pattern = new RegExp(known.map((token) => token.replace(/[{}]/g, '\\$&')).join('|'), 'g');
	const kept = template.split('\n').filter((line) => {
		const used = known.filter((token) => line.includes(token));
		return used.length === 0 || used.some((token) => values[token] !== '');
	});
	return kept
		.map((line) => line.replace(pattern, (token) => values[token as keyof FillValues]))
		.join('\n')
		.replace(/\n(?:[ \t]*\n){2,}/g, '\n\n')
		.trim();
}
