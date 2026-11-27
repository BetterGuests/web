import type { StayPhase, TripStay } from '#lib/trips/types.ts';

export const CHECKOUT_LEAD_MS = 3 * 60 * 60 * 1000;

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export type CheckoutWindow = 'not_yet' | 'open' | 'done' | 'none';

const STAYING: readonly StayPhase[] = ['check_in_open', 'checked_in'];
const LEFT: readonly StayPhase[] = ['checked_out', 'completed'];

export function checkoutOpensAt(checkOutAt: string): string {
	const moment = new Date(checkOutAt);
	if (Number.isNaN(moment.getTime())) return '';
	return new Date(moment.getTime() - CHECKOUT_LEAD_MS).toISOString();
}

export function checkoutWindow(
	stay: Pick<TripStay, 'role' | 'phase' | 'checkOutOpensAt'>,
	now: Date = new Date()
): CheckoutWindow {
	if (stay.role !== 'guest') return 'none';
	if (LEFT.includes(stay.phase)) return 'done';
	if (!STAYING.includes(stay.phase)) return 'none';
	return now < new Date(stay.checkOutOpensAt) ? 'not_yet' : 'open';
}

export function timeUntil(iso: string, now: Date = new Date()): string {
	const left = new Date(iso).getTime() - now.getTime();
	if (Number.isNaN(left) || left <= 0) return 'now';
	if (left >= 2 * DAY_MS) return `${Math.floor(left / DAY_MS)} days`;
	const hours = Math.floor(left / HOUR_MS);
	const minutes = Math.ceil((left % HOUR_MS) / MINUTE_MS);
	if (hours === 0) return `${minutes}m`;
	if (minutes === 60) return `${hours + 1}h`;
	return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
}
