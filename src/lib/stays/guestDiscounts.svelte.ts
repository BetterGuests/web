import { api } from '#lib/api/api.ts';
import { parseGuestDiscounts } from '#lib/stays/guestDiscount.ts';

const state = $state<{ percents: Record<string, number> }>({ percents: {} });

export async function loadGuestDiscounts(): Promise<void> {
	try {
		state.percents = parseGuestDiscounts(await api('/api/v1/guest/listing-discounts'));
	} catch {
		state.percents = {};
	}
}

export function clearGuestDiscounts(): void {
	state.percents = {};
}

export function guestDiscountPercent(listingId: string): number {
	return state.percents[listingId] ?? 0;
}
