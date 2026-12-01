import { readArray, readNumber, readString } from '../api/json.ts';
import { monthName } from './calendar.ts';
import { DEFAULT_FILTERS } from './stayFilters.ts';
import type { Interpretation, StayFilters, StayType, StayTypeFilter } from '#lib/stays/types.ts';

type QueryReader = Pick<URLSearchParams, 'get'>;

const PLACE_PLACEHOLDER = 'Search locations…';
const DESCRIPTION_PLACEHOLDER = 'City, or “cabin for 4 with a pool”';

const LONGEST_PLACE_NAME_IN_WORDS = 5;
const DESCRIPTION_SIGNS =
	/\d|\$|\b(for|with|under|below|near|next|this|weekend|week|month|tonight|tomorrow|people|guests?|adults?|kids?|dogs?|cats?|pets?|pool|hot tub|cabin|cheap)\b/i;
const FILTER_PARAMS = ['sleeps', 'type', 'kind', 'min', 'max', 'amenities'] as const;
const FILTER_AMENITY_KEYS: Readonly<Record<string, string>> = {
	free_parking: 'parking',
	pets_allowed: 'pets',
	wifi: 'wifi',
	outdoor_pool: 'pool'
};
const FLEXIBLE_LENGTHS = ['weekend', 'week', 'month'];
const STAY_TYPES_BY_KEY: Readonly<Record<string, StayTypeFilter>> = {
	room: 'Room',
	house: 'House',
	unique: 'Unique stay'
};
const PROPERTY_TYPES_BY_KEY: Readonly<Record<string, StayType>> = {
	house: 'House',
	apartment: 'Apartment',
	condo: 'Condo',
	townhouse: 'Townhouse',
	villa: 'Villa',
	cabin: 'Cabin',
	cottage: 'Cottage'
};

export function wherePlaceholder(describing: boolean): string {
	return describing ? DESCRIPTION_PLACEHOLDER : PLACE_PLACEHOLDER;
}

export function isDescription(text: string): boolean {
	const words = text.trim().split(/\s+/);
	if (words.length < 2) return false;
	return words.length > LONGEST_PLACE_NAME_IN_WORDS || DESCRIPTION_SIGNS.test(text);
}

const strings = (body: unknown, key: string): string[] =>
	readArray(body, key).filter((item): item is string => typeof item === 'string');

export function toInterpretation(body: unknown): Interpretation {
	return {
		place: readString(body, 'place'),
		checkIn: readString(body, 'check_in'),
		checkOut: readString(body, 'check_out'),
		flexibleLength: readString(body, 'flexible_length'),
		flexibleMonths: readArray(body, 'flexible_months').filter(
			(item): item is number => typeof item === 'number'
		),
		adults: readNumber(body, 'adults'),
		children: readNumber(body, 'children'),
		infants: readNumber(body, 'infants'),
		pets: readNumber(body, 'pets'),
		minNightly: readNumber(body, 'min_nightly_usd'),
		maxNightly: readNumber(body, 'max_nightly_usd'),
		stayType: readString(body, 'stay_type'),
		propertyType: readString(body, 'property_type'),
		amenities: strings(body, 'amenities'),
		unmatched: strings(body, 'unmatched')
	};
}

function dayText(isoDate: string): string {
	const [, month = 0, day = 0] = isoDate.split('-').map(Number);
	return month && day ? `${monthName(month - 1)} ${day}` : '';
}

function datesText({ checkIn, checkOut, flexibleLength, flexibleMonths }: Interpretation): string {
	if (checkIn) return [dayText(checkIn), dayText(checkOut)].filter(Boolean).join(' – ');
	const months = flexibleMonths.map((month) => monthName(month - 1)).join(', ');
	if (!FLEXIBLE_LENGTHS.includes(flexibleLength) && !months) return '';
	const length = FLEXIBLE_LENGTHS.includes(flexibleLength) ? flexibleLength : 'week';
	return months ? `A ${length} in ${months}` : `A ${length}`;
}

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

function guestsText({ adults, children, infants, pets }: Interpretation): string {
	const counts: [number, string][] = [
		[adults + children, 'guest'],
		[infants, 'infant'],
		[pets, 'pet']
	];
	return counts
		.filter(([count]) => count > 0)
		.map(([count, word]) => plural(count, word))
		.join(', ');
}

function filterAmenities({ amenities, pets }: Interpretation): string[] {
	const wanted = pets > 0 ? [...amenities, 'pets_allowed'] : amenities;
	return [...new Set(wanted.map((key) => FILTER_AMENITY_KEYS[key] ?? key))];
}

export function resultParams(found: Interpretation): [string, string][] {
	const sleeps = found.adults + found.children;
	const params: [string, string][] = [
		['where', found.place],
		['dates', datesText(found)],
		['guests', guestsText(found)],
		['sleeps', sleeps > 1 ? String(sleeps) : ''],
		['type', found.stayType in STAY_TYPES_BY_KEY ? found.stayType : ''],
		['kind', found.propertyType],
		['min', found.minNightly ? String(found.minNightly) : ''],
		['max', found.maxNightly ? String(found.maxNightly) : ''],
		['amenities', filterAmenities(found).join(',')]
	];
	return params.filter(([, value]) => value !== '');
}

export function filterKey(params: QueryReader): string {
	return FILTER_PARAMS.map((name) => params.get(name) ?? '').join('|');
}

function positive(params: QueryReader, name: string, fallback: number): number {
	const value = Number(params.get(name));
	return Number.isFinite(value) && value > 0 ? value : fallback;
}

export function filtersFromParams(params: QueryReader): StayFilters {
	return {
		guests: positive(params, 'sleeps', DEFAULT_FILTERS.guests),
		minNightly: positive(params, 'min', DEFAULT_FILTERS.minNightly),
		maxNightly: positive(params, 'max', DEFAULT_FILTERS.maxNightly),
		type: STAY_TYPES_BY_KEY[params.get('type') ?? ''] ?? DEFAULT_FILTERS.type,
		propertyType: PROPERTY_TYPES_BY_KEY[params.get('kind') ?? ''] ?? DEFAULT_FILTERS.propertyType,
		amenities: (params.get('amenities') ?? '').split(',').filter(Boolean)
	};
}

export function unmatchedNotice(unmatched: readonly string[]): string {
	return unmatched.length ? `Not filtered: ${unmatched.join(', ')}` : '';
}
