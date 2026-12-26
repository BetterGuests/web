import type { CancelledBy } from './types.ts';

const NOT_BY_GUEST: readonly CancelledBy[] = [
	'host',
	'expired',
	'team',
	'payment_failed',
	'dates_taken'
];

export function parseCancelledBy(value: string): CancelledBy {
	return NOT_BY_GUEST.find((reason) => reason === value) ?? 'guest';
}

export function cancelledHeadline(cancelledBy: CancelledBy): string {
	if (cancelledBy === 'expired') return 'The request ran out of time';
	if (cancelledBy === 'payment_failed') return 'The payment did not go through';
	if (cancelledBy === 'dates_taken') return 'The dates were booked somewhere else';
	if (cancelledBy === 'team') return 'Better Guests cancelled this stay';
	return cancelledBy === 'host' ? 'The host cancelled' : 'The guest cancelled';
}
