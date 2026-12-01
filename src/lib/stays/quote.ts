import { readArray, readNumber, readString } from '../api/json.ts';

export interface Quote {
	readonly nightlyCents: readonly number[];
	readonly stayCents: number;
	readonly cleaningFeeCents: number;
	readonly totalCents: number;
	readonly minimumNights: number;
	readonly currency: string;
}

export function parseQuote(raw: unknown): Quote {
	return {
		nightlyCents: readArray(raw, 'nights').map((night) => readNumber(night, 'price_cents')),
		stayCents: readNumber(raw, 'stay_cents'),
		cleaningFeeCents: readNumber(raw, 'cleaning_fee_cents'),
		totalCents: readNumber(raw, 'total_cents'),
		minimumNights: readNumber(raw, 'minimum_nights', 1),
		currency: readString(raw, 'currency', 'USD')
	};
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
		? stayLine(first, quote.stayCents, nights, money)
		: nightsCount(nights);
}

export function tooShortFor(quote: Quote | null, nights: number): string {
	if (!quote || nights < 1 || nights >= quote.minimumNights) return '';
	return `This stay needs at least ${nightsCount(quote.minimumNights)}.`;
}
