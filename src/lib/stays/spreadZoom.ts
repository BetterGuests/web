import { CLUSTER_RADIUS_PX, clusterPoints } from '#lib/stays/cluster.ts';
import { distanceKm } from '#lib/stays/geo.ts';
import type { LatLon } from '#lib/stays/types.ts';

const TILE_SIZE = 512;
const ZOOM_STEP = 0.25;
const MAX_LAT = 85.0511;
const STACK_GAP_PX = 40;
export const NEARBY_KM = 250;
export const STACK_ZOOM = 16;

interface Viewport {
	width: number;
	height: number;
}

interface SpreadOptions {
	minZoom: number;
	maxZoom: number;
	radius?: number;
}

function worldPixels(lat: number, lon: number, zoom: number) {
	const size = TILE_SIZE * 2 ** zoom;
	const clamped = Math.max(-MAX_LAT, Math.min(MAX_LAT, lat));
	const sin = Math.sin((clamped * Math.PI) / 180);
	return {
		x: ((lon + 180) / 360) * size,
		y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size
	};
}

export function markerCount(
	points: readonly (LatLon & { id: string })[],
	center: LatLon,
	zoom: number,
	viewport: Viewport,
	radius = CLUSTER_RADIUS_PX
): number {
	const origin = worldPixels(center.lat, center.lon, zoom);
	const inView = points
		.map((point) => {
			const pixel = worldPixels(point.lat, point.lon, zoom);
			return { ...point, x: pixel.x - origin.x, y: pixel.y - origin.y };
		})
		.filter(
			(point) => Math.abs(point.x) <= viewport.width / 2 && Math.abs(point.y) <= viewport.height / 2
		);
	return clusterPoints(inView, radius).length;
}

export function separates(
	points: readonly (LatLon & { id: string })[],
	zoom: number,
	radius = CLUSTER_RADIUS_PX
): boolean {
	const pixels = points.map((point) => ({ ...point, ...worldPixels(point.lat, point.lon, zoom) }));
	return clusterPoints(pixels, radius).length > 1;
}

export function stackOffsets(ids: readonly string[]): [string, number][] {
	const middle = (ids.length - 1) / 2;
	return [...ids].sort().map((id, index) => [id, (index - middle) * STACK_GAP_PX]);
}

export function spreadZoom(
	points: readonly (LatLon & { id: string })[],
	center: LatLon,
	viewport: Viewport,
	{ minZoom, maxZoom, radius }: SpreadOptions
): number {
	if (points.length > 1 && !separates(points, maxZoom, radius)) {
		return Math.max(minZoom, Math.min(STACK_ZOOM, maxZoom));
	}
	let best = minZoom;
	let bestCount = -1;
	for (let zoom = minZoom; zoom <= maxZoom; zoom += ZOOM_STEP) {
		const count = markerCount(points, center, zoom, viewport, radius);
		if (count > bestCount) {
			best = zoom;
			bestCount = count;
		}
	}
	return best;
}

export function nearbyPoints<T extends LatLon>(
	points: readonly T[],
	around: LatLon,
	radiusKm = NEARBY_KM
): T[] {
	return points.filter((point) => distanceKm(point, around) <= radiusKm);
}

export function centroid(points: readonly LatLon[]): LatLon | null {
	if (points.length === 0) return null;
	const lat = points.reduce((sum, point) => sum + point.lat, 0) / points.length;
	const lon = points.reduce((sum, point) => sum + point.lon, 0) / points.length;
	return { lat, lon };
}

export function nearestTo<T extends LatLon>(points: readonly T[], around: LatLon): T | undefined {
	let nearest: T | undefined;
	let nearestKm = Infinity;
	for (const point of points) {
		const km = distanceKm(point, around);
		if (km < nearestKm) {
			nearest = point;
			nearestKm = km;
		}
	}
	return nearest;
}
