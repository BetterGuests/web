import { distanceKm } from '#lib/stays/geo.ts';
import type { LatLon } from '#lib/stays/types.ts';

const OSRM_URL = 'https://router.project-osrm.org/route/v1/driving';
export const ROUTE_COLOR = '#2f6fed';
const ROUTE_WIDTH_PX = 5;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;

type Corner = [number, number];

interface OsrmResponse {
	routes?: { duration: number; geometry: { coordinates: Corner[] } }[];
}

export interface DrivingRoute {
	points: LatLon[];
	durationSeconds: number;
}

interface RouteFeatureCollection {
	type: 'FeatureCollection';
	features: {
		type: 'Feature';
		properties: { color: string; width: number };
		geometry: { type: 'LineString'; coordinates: Corner[] };
	}[];
}

export function straightRoute(from: LatLon, to: LatLon): LatLon[] {
	return [from, to];
}

/** The first `fraction` (0–1) of a path, measured by distance, ending on an interpolated point. */
export function partialRoute(points: readonly LatLon[], fraction: number): LatLon[] {
	const [start] = points;
	if (!start) return [];
	if (fraction >= 1) return [...points];
	const legs = points.slice(1).map((to, index) => {
		const from = points[index] ?? to;
		return { from, to, km: distanceKm(from, to) };
	});
	let remaining = Math.max(0, fraction) * legs.reduce((total, leg) => total + leg.km, 0);
	const drawn: LatLon[] = [start];
	for (const { from, to, km } of legs) {
		if (remaining >= km) {
			drawn.push(to);
			remaining -= km;
			continue;
		}
		const share = km > 0 ? remaining / km : 0;
		drawn.push({
			lat: from.lat + (to.lat - from.lat) * share,
			lon: from.lon + (to.lon - from.lon) * share
		});
		break;
	}
	return drawn;
}

export function routeBounds(points: readonly LatLon[]): [Corner, Corner] {
	const lons = points.map((point) => point.lon);
	const lats = points.map((point) => point.lat);
	return [
		[Math.min(...lons), Math.min(...lats)],
		[Math.max(...lons), Math.max(...lats)]
	];
}

export function routeLine(points: readonly LatLon[]): RouteFeatureCollection {
	return {
		type: 'FeatureCollection',
		features: [
			{
				type: 'Feature',
				properties: { color: ROUTE_COLOR, width: ROUTE_WIDTH_PX },
				geometry: { type: 'LineString', coordinates: points.map((p): Corner => [p.lon, p.lat]) }
			}
		]
	};
}

export function routeMidpoint(points: readonly LatLon[]): LatLon {
	const legs = points.slice(1).map((to, index) => {
		const from = points[index] ?? to;
		return { from, to, km: distanceKm(from, to) };
	});
	let remaining = legs.reduce((total, leg) => total + leg.km, 0) / 2;
	for (const { from, to, km } of legs) {
		if (km > 0 && remaining <= km) {
			const share = remaining / km;
			return {
				lat: from.lat + (to.lat - from.lat) * share,
				lon: from.lon + (to.lon - from.lon) * share
			};
		}
		remaining -= km;
	}
	const [start] = points;
	if (!start) throw new Error('A route needs at least one point');
	return start;
}

export function formatMinutes(seconds: number): string {
	const total = Math.max(1, Math.round(seconds / SECONDS_PER_MINUTE));
	const hours = Math.floor(total / MINUTES_PER_HOUR);
	const minutes = total % MINUTES_PER_HOUR;
	if (hours === 0) return `${minutes} min`;
	return minutes === 0 ? `${hours} hr` : `${hours} hr ${minutes} min`;
}

export async function fetchRoute(
	from: LatLon,
	to: LatLon,
	signal?: AbortSignal
): Promise<DrivingRoute> {
	const path = `${from.lon},${from.lat};${to.lon},${to.lat}`;
	const response = await fetch(`${OSRM_URL}/${path}?overview=full&geometries=geojson`, { signal });
	if (!response.ok) throw new Error(`Route lookup failed (${response.status})`);
	const body = (await response.json()) as OsrmResponse;
	const found = body.routes?.[0];
	if (!found || found.geometry.coordinates.length < 2) throw new Error('No route found');
	return {
		points: found.geometry.coordinates.map(([lon, lat]) => ({ lat, lon })),
		durationSeconds: found.duration
	};
}
