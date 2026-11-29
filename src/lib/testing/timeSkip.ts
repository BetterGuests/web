export const TIME_SKIP_STAGES = [
	{ value: 'arrival', label: 'Arrival day', detail: 'Check-in opens' },
	{ value: 'checkout', label: 'Checkout day', detail: 'Photos and checkout open' },
	{ value: 'reviews', label: 'After the stay', detail: 'Reviews open' },
	{ value: 'payout', label: 'Payout day', detail: 'The host payout becomes due' }
] as const;

export type TimeSkipStage = (typeof TIME_SKIP_STAGES)[number]['value'];

const BOOKING_PATH =
	/^\/(?:trips|book|hosting\/reservations)\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?:\/|$)/i;

export function bookingIdIn(pathname: string): string {
	return BOOKING_PATH.exec(pathname)?.[1] ?? '';
}

export function offeredStages(values: readonly unknown[]) {
	return TIME_SKIP_STAGES.filter((stage) => values.includes(stage.value));
}
