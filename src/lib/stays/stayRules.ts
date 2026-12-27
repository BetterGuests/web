import {
	readArray,
	readBoolean,
	readField,
	readNumber,
	readOptionalNumber,
	readString
} from '../api/json.ts';
import type { CheckoutNight, CheckoutQuote, CheckoutStay } from '../api/checkoutQuoteParsing.ts';
import { isoDay } from '../requests/tripChange.ts';
import { nightsBetween } from '../requests/nights.ts';
import type { BookedRange } from './availability.ts';
import { nightsCount } from './quote.ts';

export type NightState = 'open' | 'booked' | 'short_notice' | 'not_open_yet' | 'closed';

export interface DayRule {
	readonly night: NightState;
	readonly minimumNights: number;
	readonly arrivals: boolean;
	readonly departures: boolean;
	readonly priceCents?: number;
}

export interface AirbnbRate {
	readonly url: string;
	readonly markupBps: number;
	readonly directMarkupBps: number;
}

export interface StayRules {
	readonly connected: boolean;
	readonly currency: string;
	readonly days: ReadonlyMap<string, DayRule>;
	readonly airbnb?: AirbnbRate;
}

export const NO_RULES: StayRules = { connected: false, currency: '', days: new Map() };

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const NIGHTS: readonly NightState[] = ['open', 'booked', 'short_notice', 'not_open_yet', 'closed'];

const CLOSED_REASONS: Readonly<Record<Exclude<NightState, 'open' | 'booked'>, string>> = {
	short_notice: 'the host needs more notice before a stay',
	not_open_yet: 'the host has not opened those dates yet',
	closed: 'the host has closed those dates'
};

const CLOSED_CODES: Readonly<Record<Exclude<NightState, 'open' | 'booked'>, string>> = {
	short_notice: 'short_notice',
	not_open_yet: 'not_open_yet',
	closed: 'dates_closed'
};

export class RuleBroken extends Error {
	readonly status: number;
	readonly code: string;

	constructor(status: number, code: string, message: string) {
		super(message);
		this.name = 'RuleBroken';
		this.status = status;
		this.code = code;
	}
}

function readAirbnbRate(raw: unknown): AirbnbRate | undefined {
	const url = readString(raw, 'url');
	if (!url.startsWith('https://www.airbnb.com/rooms/')) return undefined;
	return {
		url,
		markupBps: readNumber(raw, 'markup_bps'),
		directMarkupBps: readNumber(raw, 'direct_markup_bps')
	};
}

export function parseStayRules(raw: unknown): StayRules {
	const days = new Map<string, DayRule>();
	for (const item of readArray(raw, 'days')) {
		const date = readString(item, 'date');
		if (!ISO_DAY.test(date)) continue;
		const night = readString(item, 'night');
		days.set(date, {
			night: NIGHTS.find((known) => known === night) ?? 'closed',
			minimumNights: Math.max(1, readNumber(item, 'minimum_nights', 1)),
			arrivals: readBoolean(item, 'arrivals'),
			departures: readBoolean(item, 'departures'),
			priceCents: readOptionalNumber(item, 'price_cents')
		});
	}
	return {
		connected: readBoolean(raw, 'connected'),
		currency: readString(raw, 'currency'),
		days,
		airbnb: readAirbnbRate(readField(raw, 'airbnb'))
	};
}

export function shifted(day: Date, days: number): Date {
	return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);
}

function localDay(date: string): Date {
	return new Date(`${date}T00:00`);
}

function nightsOf({ startsOn, endsOn }: CheckoutStay): string[] {
	const first = localDay(startsOn);
	return Array.from({ length: Math.max(0, nightsBetween(startsOn, endsOn)) }, (_, index) =>
		isoDay(shifted(first, index))
	);
}

export function closedRanges({ days }: StayRules): BookedRange[] {
	const ranges: BookedRange[] = [];
	for (const [date, rule] of days) {
		if (rule.night === 'open') continue;
		const start = localDay(date);
		const last = ranges.at(-1);
		if (last?.end.getTime() === start.getTime()) last.end = shifted(start, 1);
		else ranges.push({ start, end: shifted(start, 1) });
	}
	return ranges;
}

export function brokenRule({ days }: StayRules, stay: CheckoutStay): RuleBroken | null {
	const nights = nightsOf(stay);
	const closed = nights
		.map((date) => days.get(date)?.night ?? 'open')
		.find((night) => night !== 'open');
	if (closed === 'booked') {
		return new RuleBroken(409, '', 'those dates are no longer available');
	}
	if (closed) return new RuleBroken(422, CLOSED_CODES[closed], CLOSED_REASONS[closed]);
	const arrival = days.get(stay.startsOn);
	if (arrival?.arrivals === false) {
		return new RuleBroken(422, 'no_check_in', 'guests cannot check in on that day');
	}
	if (arrival && nights.length < arrival.minimumNights) {
		return new RuleBroken(
			422,
			'stay_too_short',
			`a stay from that day needs at least ${nightsCount(arrival.minimumNights)}`
		);
	}
	if (days.get(stay.endsOn)?.departures === false) {
		return new RuleBroken(422, 'no_check_out', 'guests cannot check out on that day');
	}
	return null;
}

function openMinimums({ days }: StayRules): number[] {
	return [...days.values()]
		.filter((rule) => rule.night === 'open' && rule.arrivals)
		.map((rule) => rule.minimumNights);
}

export function minimumStay(rules: StayRules, fallback: number, start: Date | null): string {
	const chosen = start ? rules.days.get(isoDay(start)) : undefined;
	if (start && chosen) {
		const from = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
		return `Minimum stay from ${from}: ${nightsCount(chosen.minimumNights)}`;
	}
	const minimums = openMinimums(rules);
	if (!minimums.length) return `Minimum stay: ${nightsCount(fallback)}`;
	const least = Math.min(...minimums);
	const most = Math.max(...minimums);
	return least === most
		? `Minimum stay: ${nightsCount(least)}`
		: `Minimum stay: ${least} to ${nightsCount(most)}, by check-in day`;
}

export function calendarNote(rules: StayRules, start: Date | null): string {
	return openMinimums(rules).some((nights) => nights > 1) ? minimumStay(rules, 1, start) : '';
}

export function dayMinimum(day: Date, { days }: StayRules): string {
	const rule = days.get(isoDay(day));
	if (rule?.night !== 'open') return '';
	if (!rule.arrivals) return 'no check-in';
	return rule.minimumNights > 1 ? `${rule.minimumNights}-night minimum` : '';
}

export function nightsEstimate(rules: StayRules, stay: CheckoutStay): CheckoutQuote | null {
	const nights: CheckoutNight[] = [];
	for (const date of nightsOf(stay)) {
		const amountCents = rules.days.get(date)?.priceCents;
		if (!amountCents) return null;
		nights.push({ date, amountCents });
	}
	if (!nights.length || !rules.currency) return null;
	const totalCents = nights.reduce((sum, night) => sum + night.amountCents, 0);
	return {
		quoteId: '',
		bookingUrl: '',
		currency: rules.currency,
		lines: [{ kind: 'stay', label: nightsCount(nights.length), amountCents: totalCents }],
		nights,
		totalCents,
		estimate: true
	};
}
