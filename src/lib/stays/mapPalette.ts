import type { MapPalette } from '#lib/stays/types.ts';

export const APPLE_PALETTE: MapPalette = {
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
	halo: '#ffffff',
	globe: {
		land: '#b1de81',
		water: '#0d9ef4',
		park: '#9fcc81',
		relief: { 'raster-saturation': 0.35, 'raster-contrast': 0.08 }
	}
};

const RELIEF_MAX_ZOOM = 5;

export function reliefSource() {
	return {
		tiles: `${location.origin}/relief/{z}/{x}/{y}.webp`,
		maxzoom: RELIEF_MAX_ZOOM,
		attribution: 'Natural Earth'
	};
}
