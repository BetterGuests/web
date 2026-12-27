import type { CheckoutStay } from '../api/checkoutQuoteParsing.ts';
import { airbnbTotal, exactNightly, stayCharge } from './stayPricing.ts';
import { nightsEstimate, type AirbnbRate, type StayRules } from './stayRules.ts';
import type { Stay } from './types.ts';

export interface AirbnbComparison {
	readonly charge: number;
	readonly airbnbTotal: number;
	readonly extra: number;
	readonly perNight: boolean;
	readonly href: string;
}

export interface ComparedStay {
	readonly stay: Stay;
	readonly rules: StayRules;
	readonly dates: CheckoutStay | null;
	readonly nights: number;
	readonly fullTotal: number | null;
}

const BASIS_POINTS = 10_000;
const CENTS_PER_DOLLAR = 100;
const PLATFORM_CURRENCY = 'USD';

function markedUp(dollars: number, bps: number): number {
	return (dollars * (BASIS_POINTS + bps)) / BASIS_POINTS;
}

function calendarNights(rules: StayRules, dates: CheckoutStay | null, stay: Stay): number {
	if (!dates) return exactNightly(stay);
	return (nightsEstimate(rules, dates)?.totalCents ?? 0) / CENTS_PER_DOLLAR;
}

function fromCalendar(compared: ComparedStay, rate: AirbnbRate): [number, number] {
	const { stay, rules, dates, fullTotal } = compared;
	if (rules.currency !== PLATFORM_CURRENCY) return [0, 0];
	const base = calendarNights(rules, dates, stay);
	return [fullTotal ?? markedUp(base, rate.directMarkupBps), markedUp(base, rate.markupBps)];
}

function fromHost({ stay, dates, nights, fullTotal }: ComparedStay): [number, number] {
	const counted = dates ? nights : 1;
	return [fullTotal ?? stayCharge(stay, counted), airbnbTotal(stay, counted, fullTotal !== null)];
}

export function compareWithAirbnb(compared: ComparedStay): AirbnbComparison | null {
	const rate = compared.rules.airbnb;
	const href = rate?.url ?? compared.stay.airbnb?.url;
	if (!href) return null;
	const [charge, theirs] = rate ? fromCalendar(compared, rate) : fromHost(compared);
	const extra = Math.round(theirs) - Math.round(charge);
	if (charge <= 0 || extra <= 0) return null;
	return {
		charge,
		airbnbTotal: Math.round(theirs),
		extra,
		perNight: !compared.dates,
		href
	};
}
