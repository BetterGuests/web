export const BUNDLE_AMOUNT = 50;
export const BUNDLE_COUNT = 3;
export const MAX_BACK = BUNDLE_AMOUNT * BUNDLE_COUNT;

const CAP_PERCENT = 25;
const CENTS_PER_DOLLAR = 100;

export function maxBackFor(stayTotal: number): number {
	if (stayTotal <= 0) return MAX_BACK;
	const capCents = Math.floor((Math.round(stayTotal * CENTS_PER_DOLLAR) * CAP_PERCENT) / 100);
	return Math.min(MAX_BACK, capCents / CENTS_PER_DOLLAR);
}
