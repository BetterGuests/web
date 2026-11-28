import { checkoutWindow } from '../trips/checkoutWindow.ts';
import { formatMoment } from '../trips/trips.ts';
import type { TripStay } from '../trips/types.ts';

export type FinishPlan = 'check_out' | 'checked_out' | 'later';

type Leaving = Pick<TripStay, 'role' | 'phase' | 'checkOutOpensAt' | 'timeZone'>;

export function finishPlan(stay: Leaving | null, now: Date = new Date()): FinishPlan {
	const window = stay ? checkoutWindow(stay, now) : 'none';
	if (window === 'open') return 'check_out';
	return window === 'done' ? 'checked_out' : 'later';
}

export function notCheckedOutLine(stay: Leaving | null, now: Date = new Date()): string {
	if (stay && checkoutWindow(stay, now) === 'not_yet') {
		return `You are not checked out yet. Checkout opens ${formatMoment(stay.checkOutOpensAt, stay.timeZone)}.`;
	}
	return 'You are not checked out yet.';
}
