import { nightlyPrice } from '#lib/stays/stayPricing.ts';
import type { FilterAmenity, Stay, StayFilters, StayTypeFilter } from '#lib/stays/types.ts';

export const STAY_TYPES: readonly StayTypeFilter[] = ['Any', 'Room', 'House', 'Unique stay'];

export const FILTER_AMENITIES: readonly FilterAmenity[] = [
	{ key: 'parking', label: 'Free parking', image: '/icons/parking.webp', pattern: /parking/i },
	{ key: 'pets', label: 'Pets allowed', image: '/icons/pets.webp', pattern: /^pets allowed$/i },
	{ key: 'wifi', label: 'Fast wifi', image: '/icons/wifi.webp', pattern: /wifi/i },
	{ key: 'pool', label: 'Pool', image: '/icons/pool.webp', pattern: /pool/i }
];
export const DEFAULT_MAX_NIGHTLY = 1000;

export const DEFAULT_FILTERS: StayFilters = {
	guests: 1,
	minNightly: 0,
	maxNightly: DEFAULT_MAX_NIGHTLY,
	type: 'Any',
	propertyType: 'Any',
	amenities: []
};

export function amenityLabel(key: string): string {
	const words = key.replaceAll('_', ' ');
	return words.charAt(0).toUpperCase() + words.slice(1);
}

export function toggledAmenity(amenities: readonly string[], key: string): string[] {
	return amenities.includes(key) ? amenities.filter((item) => item !== key) : [...amenities, key];
}

export function matchesFilters(stay: Stay, filters: StayFilters): boolean {
	const nightly = nightlyPrice(stay);
	return (
		stay.guests >= filters.guests &&
		nightly >= filters.minNightly &&
		(nightly <= filters.maxNightly || filters.maxNightly >= DEFAULT_MAX_NIGHTLY) &&
		(filters.type === 'Any' || stay.category === filters.type) &&
		(filters.propertyType === 'Any' || stay.type === filters.propertyType) &&
		filters.amenities.every((key) => {
			const option = FILTER_AMENITIES.find((item) => item.key === key);
			if (!option) return stay.amenities.includes(amenityLabel(key));
			const offered = key === 'pets' ? [...stay.amenities, ...stay.rules] : stay.amenities;
			return offered.some((name) => option.pattern.test(name));
		})
	);
}

export function countActiveFilters(filters: StayFilters): number {
	return [
		filters.guests !== DEFAULT_FILTERS.guests,
		filters.minNightly !== DEFAULT_FILTERS.minNightly ||
			filters.maxNightly !== DEFAULT_FILTERS.maxNightly,
		filters.type !== DEFAULT_FILTERS.type || filters.propertyType !== DEFAULT_FILTERS.propertyType,
		filters.amenities.length > 0
	].filter(Boolean).length;
}
