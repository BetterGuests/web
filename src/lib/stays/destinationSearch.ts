import { readArray, readField, readNumber, readOptionalString, readString } from '#lib/api/json.ts';

/**
 * The server decides which homes a search shows (GET /api/v1/listings/search).
 * This file only builds the request, reads the answer and words the result.
 */
export type SearchStatus =
	| 'ok'
	| 'no_listings_in_area'
	| 'too_many_guests'
	| 'unavailable_for_dates'
	| 'unknown_destination'
	| 'geocoder_unavailable';

const STATUSES: readonly SearchStatus[] = [
	'ok',
	'no_listings_in_area',
	'too_many_guests',
	'unavailable_for_dates',
	'unknown_destination',
	'geocoder_unavailable'
];

export interface Bounds {
	readonly west: number;
	readonly south: number;
	readonly east: number;
	readonly north: number;
}

export interface Destination {
	readonly id: string;
	readonly name: string;
	readonly label: string;
	readonly kind: string;
	readonly bounds: Bounds | null;
	readonly correctedFrom?: string;
}

export interface DestinationSuggestion {
	readonly id: string;
	readonly name: string;
	readonly label: string;
	readonly listings: number;
}

export interface SearchCounts {
	readonly inArea: number;
	readonly fitGuests: number;
	readonly matching: number;
}

export interface DestinationResult {
	readonly status: SearchStatus;
	readonly destination: Destination | null;
	/** Raw listings, in the server's order; the page maps them with toStay. */
	readonly listings: readonly unknown[];
	readonly counts: SearchCounts;
	readonly suggestions: readonly DestinationSuggestion[];
}

export interface SearchRequest {
	readonly where?: string;
	readonly bbox?: Bounds;
	readonly guests?: number;
	readonly checkIn?: Date | null;
	readonly checkOut?: Date | null;
}

const COORDINATE_DIGITS = 4;

function readBounds(raw: unknown): Bounds | null {
	const west = readField(raw, 'west');
	const south = readField(raw, 'south');
	const east = readField(raw, 'east');
	const north = readField(raw, 'north');
	if ([west, south, east, north].some((value) => typeof value !== 'number')) return null;
	return {
		west: west as number,
		south: south as number,
		east: east as number,
		north: north as number
	};
}

export function readSuggestion(raw: unknown): DestinationSuggestion {
	return {
		id: readString(raw, 'id'),
		name: readString(raw, 'name'),
		label: readString(raw, 'label'),
		listings: readNumber(raw, 'listing_count')
	};
}

export function readSearchResult(body: unknown): DestinationResult {
	const rawDestination = readField(body, 'destination');
	const counts = readField(body, 'counts');
	const correctedFrom = readOptionalString(rawDestination, 'corrected_from');
	return {
		status: STATUSES.find((status) => status === readString(body, 'status')) ?? 'ok',
		destination: rawDestination
			? {
					id: readString(rawDestination, 'id'),
					name: readString(rawDestination, 'name'),
					label: readString(rawDestination, 'label'),
					kind: readString(rawDestination, 'kind'),
					bounds: readBounds(readField(rawDestination, 'bounds')),
					...(correctedFrom ? { correctedFrom } : {})
				}
			: null,
		listings: readArray(body, 'listings'),
		counts: {
			inArea: readNumber(counts, 'in_area'),
			fitGuests: readNumber(counts, 'fit_guests'),
			matching: readNumber(counts, 'matching')
		},
		suggestions: readArray(body, 'suggestions').map(readSuggestion)
	};
}

function isoDay(date: Date): string {
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${date.getFullYear()}-${month}-${day}`;
}

export function boundsParam(bounds: Bounds): string {
	return [bounds.west, bounds.south, bounds.east, bounds.north]
		.map((value) => value.toFixed(COORDINATE_DIGITS))
		.join(',');
}

export function parseBounds(text: string | null): Bounds | null {
	if (!text) return null;
	const parts = text.split(',').map(Number);
	if (parts.length !== 4 || parts.some((value) => !Number.isFinite(value))) return null;
	const [west = 0, south = 0, east = 0, north = 0] = parts;
	if (south > north || west > east || south < -90 || north > 90 || west < -180 || east > 180)
		return null;
	return { west, south, east, north };
}

export function searchQuery(request: SearchRequest): string {
	const params = new URLSearchParams();
	if (request.bbox) params.set('bbox', boundsParam(request.bbox));
	else if (request.where?.trim()) params.set('q', request.where.trim());
	if (request.guests && request.guests > 0) params.set('guests', String(request.guests));
	if (request.checkIn && request.checkOut && request.checkOut > request.checkIn) {
		params.set('check_in', isoDay(request.checkIn));
		params.set('check_out', isoDay(request.checkOut));
	}
	return params.toString();
}

export interface EmptyState {
	readonly title: string;
	readonly message: string;
	readonly action?: 'clear_filters' | 'clear_dates' | 'fewer_guests' | 'zoom_out' | 'retry';
}

/**
 * Says why a search shows no homes, instead of one "No listings" for every
 * case. Filters on this page are applied after the server answers, so
 * `filteredOut` means the server found homes that the filters then hid.
 */
export function emptyState(
	result: Pick<DestinationResult, 'status' | 'destination' | 'counts' | 'suggestions'> | null,
	where: string,
	filteredOut: boolean
): EmptyState {
	const place = (result?.destination?.name ?? '') || where || 'this area';
	if (filteredOut)
		return {
			title: 'Your filters hide every stay here',
			message: `There are stays in ${place}, but none match your filters.`,
			action: 'clear_filters'
		};
	switch (result?.status) {
		case 'unknown_destination':
			return {
				title: `We could not find “${where}”`,
				message:
					result.suggestions.length > 0
						? 'Check the spelling, or pick one of the places below.'
						: 'Check the spelling, or search a town, state or national park.'
			};
		case 'geocoder_unavailable':
			return {
				title: 'Place search is down for a moment',
				message: 'We could not look up that place. Try again, or search a town or state.',
				action: 'retry'
			};
		case 'too_many_guests':
			return {
				title: 'No stay here fits that many guests',
				message: `${result.counts.inArea} ${result.counts.inArea === 1 ? 'stay is' : 'stays are'} in ${place}, but none sleeps your group.`,
				action: 'fewer_guests'
			};
		case 'unavailable_for_dates':
			return {
				title: 'Booked on those dates',
				message: `Every stay in ${place} is taken for your dates. Try other dates.`,
				action: 'clear_dates'
			};
		case 'no_listings_in_area':
			return {
				title: `No stays in ${place} yet`,
				message: 'Zoom out or search a nearby town.',
				action: 'zoom_out'
			};
		default:
			return {
				title: 'No stays here yet',
				message: 'Move the map or search another place.',
				action: 'zoom_out'
			};
	}
}
