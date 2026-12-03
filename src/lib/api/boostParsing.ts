import { readArray, readBoolean, readNumber, readString } from '#lib/api/json.ts';

export type Placement = 'search' | 'map' | 'home' | 'saved';

export interface BoostTier {
	level: number;
	key: string;
	name: string;
	priceCents: number;
	placements: Placement[];
}

export interface Boost {
	id: string;
	listingId: string;
	tier: string;
	tierLevel: number;
	priceCents: number;
	autoRenew: boolean;
	startsAt: string;
	endsAt: string;
}

export interface BoostOverview {
	tiers: BoostTier[];
	boosts: Boost[];
}

const PLACEMENTS: readonly Placement[] = ['search', 'map', 'home', 'saved'];

function isPlacement(value: unknown): value is Placement {
	return PLACEMENTS.some((placement) => placement === value);
}

export function parseBoost(json: unknown): Boost {
	return {
		id: readString(json, 'id'),
		listingId: readString(json, 'listing_id'),
		tier: readString(json, 'tier'),
		tierLevel: readNumber(json, 'tier_level'),
		priceCents: readNumber(json, 'price_cents'),
		autoRenew: readBoolean(json, 'auto_renew'),
		startsAt: readString(json, 'starts_at'),
		endsAt: readString(json, 'ends_at')
	};
}

export function parseOverview(json: unknown): BoostOverview {
	return {
		tiers: readArray(json, 'tiers').map((tier) => ({
			level: readNumber(tier, 'level'),
			key: readString(tier, 'key'),
			name: readString(tier, 'name'),
			priceCents: readNumber(tier, 'price_cents'),
			placements: readArray(tier, 'placements').filter(isPlacement)
		})),
		boosts: readArray(json, 'boosts').map(parseBoost)
	};
}
