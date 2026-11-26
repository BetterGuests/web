import type { Coordinates } from '#lib/admin/countryCentroids.ts';

export interface ScreenPoint {
	readonly x: number;
	readonly y: number;
}

export interface ViewRect {
	readonly left: number;
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
}

export const FRONT_OF_GLOBE_DEGREES = 80;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

export function arcDegrees(a: Coordinates, b: Coordinates): number {
	const lat1 = toRadians(a.lat);
	const lat2 = toRadians(b.lat);
	const dLat = lat2 - lat1;
	const dLon = toRadians(b.lon - a.lon);
	const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
	return (2 * Math.asin(Math.min(1, Math.sqrt(h))) * 180) / Math.PI;
}

export function keysInView(
	points: readonly { readonly key: string; readonly spot: Coordinates }[],
	center: Coordinates,
	project: (spot: Coordinates) => ScreenPoint,
	rect: ViewRect
): Set<string> {
	const keys = new Set<string>();
	for (const point of points) {
		if (arcDegrees(center, point.spot) > FRONT_OF_GLOBE_DEGREES) continue;
		const { x, y } = project(point.spot);
		if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) keys.add(point.key);
	}
	return keys;
}
