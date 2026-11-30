import { nightsBetween } from './nights.ts';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_GUESTS = 50;

export interface CheckoutRequest {
	readonly listing: string;
	readonly start: string;
	readonly end: string;
	readonly guests: number;
	readonly datesWork: boolean;
}

function isDay(value: string): boolean {
	if (!DATE.test(value)) return false;
	const moment = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(moment.getTime()) && moment.toISOString().startsWith(value);
}

export function checkoutRequest(params: Pick<URLSearchParams, 'get'>): CheckoutRequest {
	const start = params.get('start') ?? '';
	const end = params.get('end') ?? '';
	return {
		listing: params.get('listing') ?? '',
		start,
		end,
		guests: Math.min(MAX_GUESTS, Math.max(1, Number(params.get('guests')) || 1)),
		datesWork: isDay(start) && isDay(end) && nightsBetween(start, end) >= 1
	};
}
