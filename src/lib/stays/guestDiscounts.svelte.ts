import { api } from '#lib/api/api.ts';
import { isRecord } from '#lib/api/json.ts';

const state = $state<{ percents: Record<string, number> }>({ percents: {} });

export function parseGuestDiscounts(body: unknown): Record<string, number> {
	const raw = isRecord(body) && isRecord(body.discounts) ? body.discounts : {};
	const percents: Record<string, number> = {};
	for (const [listingId, percent] of Object.entries(raw)) {
		if (typeof percent === 'number' && percent > 0) percents[listingId] = percent;
	}
	return percents;
}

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
