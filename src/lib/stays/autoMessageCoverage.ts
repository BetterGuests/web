import type { ArrivalGuide } from '../trips/types.ts';
import type { HostListing } from './hostListings.ts';

export interface Coverage {
	readonly total: number;
	readonly missing: readonly Pick<HostListing, 'id' | 'title'>[];
}

type Guide = Pick<ArrivalGuide, 'entryCode' | 'saved'> | null;

export function doorCodeCoverage(
	listings: readonly Pick<HostListing, 'id' | 'title'>[],
	guides: readonly Guide[]
): Coverage {
	const missing = listings.filter((_, index) => (guides[index]?.entryCode.trim() ?? '') === '');
	return { total: listings.length, missing };
}

export function firstSavedGuide<T extends Pick<ArrivalGuide, 'saved'>>(
	guides: readonly (T | null)[]
): T | null {
	return guides.find((guide): guide is T => guide?.saved === true) ?? null;
}
