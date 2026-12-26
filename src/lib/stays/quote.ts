import { readArray, readBoolean, readNumber, readOptionalString, readString } from '../api/json.ts';

export interface Quote {
	readonly nightlyCents: readonly number[];
	readonly stayCents: number;
	readonly stayBeforeDiscountCents: number;
	readonly guestTier?: string;
	readonly discountPercent: number;
	readonly discountCents: number;
	readonly totalCents: number;
	readonly minimumNights: number;
	readonly currency: string;
	readonly paysHere: boolean;
	readonly directCheckout: boolean;
	readonly bookingLink: boolean;
}

export function parseQuote(raw: unknown): Quote {
	return {
		nightlyCents: readArray(raw, 'nights').map((night) => readNumber(night, 'price_cents')),
		stayCents: readNumber(raw, 'stay_cents'),
		stayBeforeDiscountCents: readNumber(
			raw,
			'stay_before_discount_cents',
			readNumber(raw, 'stay_cents')
		),
		guestTier: readOptionalString(raw, 'guest_tier'),
		discountPercent: readNumber(raw, 'discount_percent'),
		discountCents: readNumber(raw, 'discount_cents'),
		totalCents: readNumber(raw, 'total_cents'),
		minimumNights: readNumber(raw, 'minimum_nights', 1),
		currency: readString(raw, 'currency', 'USD'),
		paysHere: readBoolean(raw, 'pays_here'),
		directCheckout: readBoolean(raw, 'direct_checkout'),
		bookingLink: readBoolean(raw, 'booking_link')
	};
}

export function onHostPage(quote: Quote | null): boolean {
	return quote !== null && (quote.directCheckout || quote.bookingLink);
}

export function samePriceEachNight({ nightlyCents }: Quote): boolean {
	return nightlyCents.every((price) => price === nightlyCents[0]);
}

export function nightsCount(nights: number): string {
	return `${nights} night${nights === 1 ? '' : 's'}`;
}

export function stayLine(
	nightlyCents: number,
	stayCents: number,
	nights: number,
	money: (cents: number) => string
): string {
	const flat = nightlyCents * nights === stayCents;
	return flat ? `${money(nightlyCents)} × ${nightsCount(nights)}` : nightsCount(nights);
}

export function quotedLine(quote: Quote, money: (cents: number) => string): string {
	const nights = quote.nightlyCents.length;
	const [first = 0] = quote.nightlyCents;
	return samePriceEachNight(quote)
		? stayLine(first, quote.stayBeforeDiscountCents, nights, money)
		: nightsCount(nights);
}

export function tooShortFor(quote: Quote | null, nights: number): string {
	if (!quote || nights < 1 || nights >= quote.minimumNights) return '';
	return `This stay needs at least ${nightsCount(quote.minimumNights)}.`;
}
