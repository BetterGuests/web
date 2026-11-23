export const MAP_MIN_ZOOM = 1.4;
export const MAP_MAX_ZOOM = 18;
export const MAP_WHEEL_ZOOM_RATE = 1 / 1800;
export const MAP_TRACKPAD_ZOOM_RATE = 1 / 450;

const APPLE_LIGHT = {
	sky: '#dbe9f6',
	horizon: '#eef3f6',
	land: '#f2efe9',
	residential: '#ece8df',
	park: '#c9e6b0',
	water: '#a9d3f1',
	waterLabel: '#4d7ea8',
	shade: '#7a7466',
	paper: '#ffffff',
	roadMajor: '#fbd37c',
	roadMinor: '#ffffff',
	casing: '#d9d2c4',
	boundary: '#b9aebd',
	building: '#e3dccf',
	label: '#4a4a4c',
	labelStrong: '#1c1c1e',
	halo: '#ffffff'
};

const APPLE_DARK = {
	sky: '#0e1a26',
	horizon: '#1c1c1e',
	land: '#242426',
	residential: '#2a2a2d',
	park: '#1f3a2a',
	water: '#1d3a57',
	waterLabel: '#7fa6cc',
	shade: '#000000',
	paper: '#3a3a3c',
	roadMajor: '#7a6a45',
	roadMinor: '#3d3d40',
	casing: '#1a1a1c',
	boundary: '#6c6475',
	building: '#313134',
	label: '#c7c7cc',
	labelStrong: '#f2f2f7',
	halo: '#1c1c1e'
};

/** @returns {Record<string, string>} */
export function appleMapPalette() {
	const forced = document.documentElement.dataset.theme;
	const dark =
		forced === 'dark' || (forced !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
	return dark ? APPLE_DARK : APPLE_LIGHT;
}

const EARTH_RADIUS_KM = 6371;
const KM_PER_MILE = 1.609344;

/**
 * @param {{lat: number, lon: number}} a
 * @param {{lat: number, lon: number}} b
 */
export function distanceKm(a, b) {
	const rad = Math.PI / 180;
	const h =
		Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
		Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
	return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** @param {number} km */
export function formatMiles(km) {
	const miles = km / KM_PER_MILE;
	return miles < 0.1 ? 'Nearby' : `${miles.toFixed(miles < 10 ? 1 : 0)} mi`;
}
