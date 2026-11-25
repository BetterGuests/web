import type { LatLon } from '#lib/stays/types.ts';

const APPLE_MAPS_URL = 'https://maps.apple.com/';
const GOOGLE_MAPS_URL = 'https://www.google.com/maps/dir/';

const pair = (point: LatLon): string => `${point.lat},${point.lon}`;

export function appleMapsUrl(from: LatLon, to: LatLon): string {
	const params = new URLSearchParams({ saddr: pair(from), daddr: pair(to), dirflg: 'd' });
	return `${APPLE_MAPS_URL}?${params.toString()}`;
}

export function googleMapsUrl(from: LatLon, to: LatLon): string {
	const params = new URLSearchParams({
		api: '1',
		origin: pair(from),
		destination: pair(to),
		travelmode: 'driving'
	});
	return `${GOOGLE_MAPS_URL}?${params.toString()}`;
}
