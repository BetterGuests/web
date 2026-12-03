import { api } from '#lib/api/api.ts';
import {
	parseBoost,
	parseOverview,
	type Boost,
	type BoostOverview
} from '#lib/api/boostParsing.ts';

export type { Boost, BoostOverview, BoostTier, Placement } from '#lib/api/boostParsing.ts';

const boostPath = (listingId: string) =>
	`/api/v1/hosting/listings/${encodeURIComponent(listingId)}/boost`;

export async function getBoosts(): Promise<BoostOverview> {
	return parseOverview(await api('/api/v1/hosting/boosts'));
}

export async function buyBoost(
	listingId: string,
	tier: string,
	autoRenew: boolean
): Promise<Boost> {
	return parseBoost(
		await api(boostPath(listingId), { method: 'POST', body: { tier, auto_renew: autoRenew } })
	);
}

export async function stopBoostRenewal(listingId: string): Promise<Boost> {
	return parseBoost(await api(boostPath(listingId), { method: 'DELETE' }));
}

export async function resumeBoostRenewal(listingId: string): Promise<Boost> {
	return parseBoost(await api(boostPath(listingId), { method: 'PUT' }));
}
