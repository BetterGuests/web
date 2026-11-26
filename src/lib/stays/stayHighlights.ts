import { FILTER_AMENITIES } from './stayFilters.ts';
import type { FilterAmenity } from './types.ts';

const MAX_HIGHLIGHTS = 3;

export function amenityHighlights(amenities: readonly string[]): FilterAmenity[] {
	return FILTER_AMENITIES.filter((option) =>
		amenities.some((amenity) => option.pattern.test(amenity))
	).slice(0, MAX_HIGHLIGHTS);
}
