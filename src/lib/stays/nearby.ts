import { distanceKm } from '#lib/stays/geo.ts';
import type { LatLon, NearbyPlace } from '#lib/stays/types.ts';

const PHOTON_URL = 'https://photon.komoot.io/api/';
const FETCH_LIMIT = 20;
const RESULT_LIMIT = 8;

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

export async function searchNearby(
	query: string,
	origin: LatLon,
	signal?: AbortSignal
): Promise<NearbyPlace[]> {
	const params = new URLSearchParams({
		q: query,
		lat: String(origin.lat),
		lon: String(origin.lon),
		limit: String(FETCH_LIMIT),
		lang: 'en'
	});
	const response = await fetch(`${PHOTON_URL}?${params.toString()}`, { signal });
	if (!response.ok) throw new Error(`Place search failed (${response.status})`);
	const body = (await response.json()) as PhotonResponse;
	return body.features
		.map((feature, index) => toPlace(feature, index, origin))
		.filter((place) => place.distanceKm <= NEARBY_RADIUS_KM)
		.sort((a, b) => a.distanceKm - b.distanceKm)
		.slice(0, RESULT_LIMIT);
}
