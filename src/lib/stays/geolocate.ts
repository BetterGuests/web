import { distanceKm } from '#lib/stays/geo.ts';

export type GeoStatus = 'idle' | 'locating' | 'located' | 'denied' | 'unavailable' | 'timeout';
export type GeoFailure = 'denied' | 'unavailable' | 'timeout';

export interface Fix {
	lat: number;
	lon: number;
	accuracy: number;
	time: number;
}

const CODE_DENIED = 1;
const CODE_TIMEOUT = 3;
const METERS_PER_KM = 1000;
const EQUATOR_METERS = 40_075_016.686;
const TILE_PIXELS = 512;
const DEGREES_TO_RADIANS = Math.PI / 180;

const JITTER_METERS = 2;
const JITTER_ACCURACY_RATIO = 0.9;
const WORSE_FIX_RATIO = 2;
const WORSE_FIX_WINDOW_MS = 15_000;

export const LOCATE_MIN_ZOOM = 12;
export const LOCATE_MAX_ZOOM = 16;
const LOCATE_ACCURACY_SHARE = 0.35;
const LOCATE_UNKNOWN_ACCURACY = 500;

export const GLIDE_MAX_METERS = 400;
export const GLIDE_MS = 900;

export function failureStatus(code: number): GeoFailure {
	if (code === CODE_DENIED) return 'denied';
	if (code === CODE_TIMEOUT) return 'timeout';
	return 'unavailable';
}

export function failureMessage(status: GeoFailure): string {
	if (status === 'denied') return 'Location is off. Allow it in your browser settings.';
	if (status === 'timeout') return 'Finding you took too long. Try again.';
	return 'We could not find your location. Try again.';
}

export function metersPerPixel(lat: number, zoom: number): number {
	return (EQUATOR_METERS * Math.cos(lat * DEGREES_TO_RADIANS)) / (TILE_PIXELS * 2 ** zoom);
}

export function accuracyPixels(accuracy: number, lat: number, zoom: number): number {
	return Math.max(0, accuracy) / metersPerPixel(lat, zoom);
}

// The zoom that lets the accuracy circle fill about a third of the short side,
// so a coarse network fix shows wide and a GPS fix lands close.
export function locateZoom(accuracy: number, lat: number, viewportMin: number): number {
	const meters = accuracy > 0 ? accuracy : LOCATE_UNKNOWN_ACCURACY;
	const diameterPx = Math.max(1, viewportMin * LOCATE_ACCURACY_SHARE);
	const zoom = Math.log2(
		(EQUATOR_METERS * Math.cos(lat * DEGREES_TO_RADIANS) * diameterPx) / (TILE_PIXELS * meters * 2)
	);
	return Math.min(LOCATE_MAX_ZOOM, Math.max(LOCATE_MIN_ZOOM, zoom));
}

export function metersBetween(a: Fix, b: Fix): number {
	return distanceKm(a, b) * METERS_PER_KM;
}

// A watch keeps reporting. Skip the repeats that only jitter, and a coarse
// network fix that arrives just after a good one.
export function shouldAdopt(prev: Fix | null, next: Fix): boolean {
	if (!prev) return true;
	const moved = metersBetween(prev, next);
	if (moved < JITTER_METERS && next.accuracy >= prev.accuracy * JITTER_ACCURACY_RATIO) {
		return false;
	}
	const recent = next.time - prev.time < WORSE_FIX_WINDOW_MS;
	return !(recent && next.accuracy > prev.accuracy * WORSE_FIX_RATIO);
}

export function easeOutCubic(t: number): number {
	return 1 - (1 - t) ** 3;
}

export function glideStart(prev: Fix | null, next: Fix): boolean {
	return prev !== null && metersBetween(prev, next) <= GLIDE_MAX_METERS;
}
