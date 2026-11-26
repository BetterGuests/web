import { distanceKm } from '#lib/stays/geo.ts';
import { api } from '#lib/api/api.ts';
import {
	categoryFor,
	placesFromResponse,
	type NearbyCategory
} from '#lib/stays/nearbyCategories.ts';
import type { LatLon, NearbyPlace } from '#lib/stays/types.ts';

const PHOTON_URL = 'https://photon.komoot.io/api/';
const FETCH_LIMIT = 20;
const NAME_SEARCH_TIMEOUT_MS = 8000;
const CATEGORY_CLIENT_TIMEOUT_MS = 8000;
const MAX_REMEMBERED_SEARCHES = 200;

export const NEARBY_RESULT_LIMIT = 6;
export const NEARBY_MIN_QUERY_LENGTH = 2;
export const NEARBY_RADIUS_KM = 60;

interface PhotonResponse {
	features: PhotonFeature[];
}

interface PhotonFeature {
	geometry: { coordinates: [number, number] };
	properties: {
		name?: string;
		street?: string;
		city?: string;
		osm_type?: string;
		osm_id?: string | number;
		osm_value?: string;
	};
}

const rememberedSearches = new Map<string, Promise<NearbyPlace[]>>();

function remembered(key: string, load: () => Promise<NearbyPlace[]>): Promise<NearbyPlace[]> {
	const known = rememberedSearches.get(key);
	if (known) return known;
	if (rememberedSearches.size >= MAX_REMEMBERED_SEARCHES) {
		const oldest = rememberedSearches.keys().next().value;
		if (oldest !== undefined) rememberedSearches.delete(oldest);
	}
	const pending = load();
	rememberedSearches.set(key, pending);
	pending.catch(() => rememberedSearches.delete(key));
	return pending;
}

function unlessAborted<T>(work: Promise<T>, signal?: AbortSignal): Promise<T> {
	if (!signal) return work;
	const abortError = () => new DOMException('Search was replaced', 'AbortError');
	if (signal.aborted) return Promise.reject(abortError());
	return new Promise<T>((resolve, reject) => {
		const abort = () => {
			reject(abortError());
		};
		signal.addEventListener('abort', abort, { once: true });
		work.then(resolve, reject).finally(() => {
			signal.removeEventListener('abort', abort);
		});
	});
}

const titleCase = (value: string): string =>
	value.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

function toPlace(feature: PhotonFeature, index: number, origin: LatLon): NearbyPlace {
	const [lon, lat] = feature.geometry.coordinates;
	const {
		osm_value: osmValue,
		street,
		city,
		osm_type: osmType,
		osm_id: osmId,
		name
	} = feature.properties;
	const detail = [osmValue ? titleCase(osmValue) : '', street ?? '', city ?? '']
		.filter(Boolean)
		.join(' · ');
	return {
		id: `${osmType ?? 'x'}${osmId ?? index}`,
		name: name ?? street ?? 'Unnamed place',
		detail,
		lat,
		lon,
		distanceKm: distanceKm(origin, { lat, lon })
	};
}

async function fetchByName(query: string, origin: LatLon): Promise<NearbyPlace[]> {
	const params = new URLSearchParams({
		q: query,
		lat: String(origin.lat),
		lon: String(origin.lon),
		limit: String(FETCH_LIMIT),
		lang: 'en'
	});
	const response = await fetch(`${PHOTON_URL}?${params.toString()}`, {
		signal: AbortSignal.timeout(NAME_SEARCH_TIMEOUT_MS)
	});
	if (!response.ok) throw new Error(`Place search failed (${response.status})`);
	const body = (await response.json()) as PhotonResponse;
	return body.features
		.map((feature, index) => toPlace(feature, index, origin))
		.filter((place) => place.distanceKm <= NEARBY_RADIUS_KM)
		.sort((a, b) => a.distanceKm - b.distanceKm)
		.slice(0, NEARBY_RESULT_LIMIT);
}

function searchByName(query: string, origin: LatLon, signal?: AbortSignal): Promise<NearbyPlace[]> {
	const key = `name:${origin.lat},${origin.lon}:${query.trim().toLowerCase()}`;
	return unlessAborted(
		remembered(key, () => fetchByName(query, origin)),
		signal
	);
}

async function fetchCategory(category: NearbyCategory, listingId: string): Promise<NearbyPlace[]> {
	const path = `/api/v1/listings/${encodeURIComponent(listingId)}/nearby?category=${encodeURIComponent(category.id)}`;
	const body = await api(path, { signal: AbortSignal.timeout(CATEGORY_CLIENT_TIMEOUT_MS) });
	return placesFromResponse(body);
}

function searchCategory(
	category: NearbyCategory,
	listingId: string,
	signal?: AbortSignal
): Promise<NearbyPlace[]> {
	const key = `category:${listingId}:${category.id}`;
	return unlessAborted(
		remembered(key, () => fetchCategory(category, listingId)),
		signal
	);
}

function distinct(places: NearbyPlace[]): NearbyPlace[] {
	const seen = new Set<string>();
	return places
		.filter((place) => !seen.has(place.id) && seen.add(place.id))
		.slice(0, NEARBY_RESULT_LIMIT);
}

export async function searchNearby(
	query: string,
	origin: LatLon,
	listingId: string,
	signal?: AbortSignal
): Promise<NearbyPlace[]> {
	const category = categoryFor(query);
	if (!category) return searchByName(query, origin, signal);
	let byCategory: NearbyPlace[] = [];
	let categoryFailure: unknown;
	try {
		byCategory = await searchCategory(category, listingId, signal);
	} catch (error) {
		if (signal?.aborted) throw error;
		categoryFailure = error;
	}
	if (byCategory.length >= NEARBY_RESULT_LIMIT) return byCategory.slice(0, NEARBY_RESULT_LIMIT);
	try {
		return distinct([...byCategory, ...(await searchByName(query, origin, signal))]);
	} catch (error) {
		if (signal?.aborted || categoryFailure !== undefined) throw error;
		return distinct(byCategory);
	}
}
