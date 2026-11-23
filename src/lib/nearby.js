import { distanceKm } from '#lib/map.js';

const PHOTON_URL = 'https://photon.komoot.io/api/';
const FETCH_LIMIT = 20;
const RESULT_LIMIT = 8;

export const NEARBY_MIN_QUERY_LENGTH = 2;
export const NEARBY_RADIUS_KM = 60;

/**
 * @typedef {Object} NearbyPlace
 * @property {string} id
 * @property {string} name
 * @property {string} detail
 * @property {number} lat
 * @property {number} lon
 * @property {number} distanceKm
 */

/** @param {string} value */
const titleCase = (value) => value.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/**
 * @param {string} query
 * @param {{lat: number, lon: number}} origin
 * @param {AbortSignal} [signal]
 * @returns {Promise<NearbyPlace[]>}
 */
export async function searchNearby(query, origin, signal) {
	const params = new URLSearchParams({
		q: query,
		lat: String(origin.lat),
		lon: String(origin.lon),
		limit: String(FETCH_LIMIT),
		lang: 'en'
	});
	const response = await fetch(`${PHOTON_URL}?${params}`, { signal });
	if (!response.ok) throw new Error(`Place search failed (${response.status})`);
	const { features } = await response.json();
	return features
		.map((/** @type {any} */ feature, /** @type {number} */ index) => {
			const [lon, lat] = feature.geometry.coordinates;
			const p = feature.properties;
			const detail = [p.osm_value ? titleCase(p.osm_value) : '', p.street ?? '', p.city ?? '']
				.filter(Boolean)
				.join(' · ');
			return {
				id: `${p.osm_type ?? 'x'}${p.osm_id ?? index}`,
				name: p.name ?? p.street ?? 'Unnamed place',
				detail,
				lat,
				lon,
				distanceKm: distanceKm(origin, { lat, lon })
			};
		})
		.filter((/** @type {NearbyPlace} */ place) => place.distanceKm <= NEARBY_RADIUS_KM)
		.sort((/** @type {NearbyPlace} */ a, /** @type {NearbyPlace} */ b) => a.distanceKm - b.distanceKm)
		.slice(0, RESULT_LIMIT);
}
