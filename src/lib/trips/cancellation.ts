import type { CancelledBy } from './types.ts';

export function refundCentsFrom(dollars: string, paidCents: number): number | null {
	const trimmed = dollars.trim();
	if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
	const cents = Math.round(Number(trimmed) * 100);
	return cents <= paidCents ? cents : null;
}

export function parseCancelledBy(value: string): CancelledBy {
	return value === 'host' || value === 'expired' || value === 'team' ? value : 'guest';
}

export function cancelledHeadline(cancelledBy: CancelledBy): string {
	if (cancelledBy === 'expired') return 'The request ran out of time';
	if (cancelledBy === 'team') return 'Better Guests cancelled this stay';
	return cancelledBy === 'host' ? 'The host cancelled' : 'The guest cancelled';
}
