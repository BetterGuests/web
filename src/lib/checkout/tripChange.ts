import { nightsBetween } from './nights.ts';
import type { CheckoutRequest } from './request.ts';

export type Trip = Pick<CheckoutRequest, 'listing' | 'start' | 'end' | 'guests'>;

export function isoDay(day: Date): string {
	const month = String(day.getMonth() + 1).padStart(2, '0');
	return `${day.getFullYear()}-${month}-${String(day.getDate()).padStart(2, '0')}`;
}

export function checkoutQuery({ listing, start, end, guests }: Trip): string {
	return new URLSearchParams({ listing, start, end, guests: String(guests) }).toString();
}

export function datesProblem(start: Date | null, end: Date | null, minimumNights: number): string {
	if (!start) return 'Pick your check-in day.';
	if (!end) return 'Pick your checkout day.';
	if (nightsBetween(isoDay(start), isoDay(end)) >= minimumNights) return '';
	return `This stay needs at least ${minimumNights} nights.`;
}

export function keepsDates(next: URLSearchParams, current: Trip): boolean {
	return (['listing', 'start', 'end'] as const).every((key) => next.get(key) === current[key]);
}
