import type { CheckoutGuests, CheckoutStay } from '../api/checkoutQuoteParsing.ts';
import { tripRequest } from '../requests/request.ts';

export interface Handoff {
	readonly stay: CheckoutStay;
	readonly guests: CheckoutGuests;
}

const MAX_OF_ONE_KIND = 50;

function count(params: Pick<URLSearchParams, 'get'>, name: string, least: number): number {
	const value = Number(params.get(name));
	return Number.isInteger(value) ? Math.min(MAX_OF_ONE_KIND, Math.max(least, value)) : least;
}

export function handoffQuery({ startsOn, endsOn }: CheckoutStay, guests: CheckoutGuests): string {
	return new URLSearchParams({
		start: startsOn,
		end: endsOn,
		adults: String(guests.adults),
		children: String(guests.children),
		infants: String(guests.infants),
		pets: String(guests.pets)
	}).toString();
}

export function readHandoff(params: Pick<URLSearchParams, 'get'>): Handoff | null {
	const { start, end, datesWork } = tripRequest(params);
	if (!datesWork) return null;
	return {
		stay: { startsOn: start, endsOn: end },
		guests: {
			adults: count(params, 'adults', 1),
			children: count(params, 'children', 0),
			infants: count(params, 'infants', 0),
			pets: count(params, 'pets', 0)
		}
	};
}
