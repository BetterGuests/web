import type { LatLon } from '#lib/stays/types.ts';

const OSRM_URL = 'https://router.project-osrm.org/route/v1/driving';
const ROUTE_COLOR = '#2f6fed';
const ROUTE_WIDTH_PX = 5;

type Corner = [number, number];

interface OsrmResponse {
	routes?: { geometry: { coordinates: Corner[] } }[];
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

export async function fetchRoute(
	from: LatLon,
	to: LatLon,
	signal?: AbortSignal
): Promise<LatLon[]> {
	const path = `${from.lon},${from.lat};${to.lon},${to.lat}`;
	const response = await fetch(`${OSRM_URL}/${path}?overview=full&geometries=geojson`, { signal });
	if (!response.ok) throw new Error(`Route lookup failed (${response.status})`);
	const body = (await response.json()) as OsrmResponse;
	const coordinates = body.routes?.[0]?.geometry.coordinates;
	if (!coordinates || coordinates.length < 2) throw new Error('No route found');
	return coordinates.map(([lon, lat]) => ({ lat, lon }));
}
