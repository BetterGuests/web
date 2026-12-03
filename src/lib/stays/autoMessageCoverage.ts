import type { ArrivalGuide } from '../trips/types.ts';

export function firstSavedGuide<T extends Pick<ArrivalGuide, 'saved'>>(
	guides: readonly (T | null)[]
): T | null {
	return guides.find((guide): guide is T => guide?.saved === true) ?? null;
}
