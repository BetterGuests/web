export const BUNDLE_AMOUNT = 50;
export const BUNDLE_COUNT = 3;
export const MAX_BACK = BUNDLE_AMOUNT * BUNDLE_COUNT;

const CAP_PERCENT = 25;
const CENTS_PER_DOLLAR = 100;

export function offeredBack(offer?: readonly { readonly amount: number }[]): number {
	return offer ? offer.reduce((sum, group) => sum + group.amount, 0) : MAX_BACK;
}

export function maxBackFor(stayTotal: number, offered: number = MAX_BACK): number {
	if (stayTotal <= 0) return offered;
	const capCents = Math.floor((Math.round(stayTotal * CENTS_PER_DOLLAR) * CAP_PERCENT) / 100);
	return Math.min(offered, capCents / CENTS_PER_DOLLAR);
}

export function capNote(offered: number, limit: number): string {
	if (limit >= offered) return '';
	return `Bundles add up to $${offered}. For this stay you can get $${limit} back, ${CAP_PERCENT}% of what you pay.`;
}
