import type { CancelledBy } from './types.ts';

export function parseCancelledBy(value: string): CancelledBy {
	return value === 'host' || value === 'expired' || value === 'team' ? value : 'guest';
}

export function cancelledHeadline(cancelledBy: CancelledBy): string {
	if (cancelledBy === 'expired') return 'The request ran out of time';
	if (cancelledBy === 'team') return 'Better Guests cancelled this stay';
	return cancelledBy === 'host' ? 'The host cancelled' : 'The guest cancelled';
}
