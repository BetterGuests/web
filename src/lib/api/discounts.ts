import { api } from '#lib/api/api.ts';
import type { FetchOptions } from '#lib/api/types.ts';
import { discountsBody, parseDiscountTiers, type DiscountTiers } from '#lib/stays/guestDiscount.ts';

const PATH = '/api/v1/hosting/discount-tiers';

export async function getDiscountTiers(options: FetchOptions = {}): Promise<DiscountTiers> {
	return parseDiscountTiers(await api(PATH, options));
}

export async function saveDiscountTiers(
	tiers: DiscountTiers['tiers'],
	inputs: readonly string[]
): Promise<DiscountTiers> {
	return parseDiscountTiers(await api(PATH, { method: 'PUT', body: discountsBody(tiers, inputs) }));
}
