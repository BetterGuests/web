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
	{ token: '{entry_instructions}', label: 'How to get in' },
	{ token: '{entry_code}', label: 'Entry code' },
	{ token: '{wifi_name}', label: 'Wi-Fi name' },
	{ token: '{wifi_password}', label: 'Wi-Fi password' },
	{ token: '{checkout_instructions}', label: 'Checkout steps' }
] as const;

export const FILL_INS = [
	{ token: '{guest_name}', label: 'Guest name' },
	{ token: '{listing_title}', label: 'Listing name' },
	{ token: '{check_in_time}', label: 'Check-in time' },
	{ token: '{check_out_time}', label: 'Checkout time' },
	...ARRIVAL_FILL_INS
] as const;

export type FillValues = Readonly<Record<(typeof FILL_INS)[number]['token'], string>>;

export function triggerLabel(trigger: AutoMessageTrigger): string {
	return TRIGGER_OPTIONS.find((option) => option.value === trigger)?.label ?? '';
}

export function parseTrigger(value: string): AutoMessageTrigger {
	return TRIGGER_OPTIONS.find((option) => option.value === value)?.value ?? 'before_check_in';
}

export function usesArrivalDetails(body: string): boolean {
	return ARRIVAL_FILL_INS.some(({ token }) => body.includes(token));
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

export function insertAt(
	text: string,
	token: string,
	start: number,
	end: number
): { text: string; caret: number } {
	return { text: text.slice(0, start) + token + text.slice(end), caret: start + token.length };
}
