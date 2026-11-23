import type { LatLon } from '#lib/stays/types.ts';

const EARTH_RADIUS_KM = 6371;
const KM_PER_MILE = 1.609344;

export function distanceKm(a: LatLon, b: LatLon): number {
	const rad = Math.PI / 180;
	const h =
		Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
		Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
	return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function formatMiles(km: number): string {
	const miles = km / KM_PER_MILE;
	return miles < 0.1 ? 'Nearby' : `${miles.toFixed(miles < 10 ? 1 : 0)} mi`;
}
