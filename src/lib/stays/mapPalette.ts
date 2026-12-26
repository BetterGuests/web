import type { MapPalette } from '#lib/stays/types.ts';

export const MAP_PALETTE: MapPalette = {
	sky: '#dbe9f6',
	horizon: '#f1f5f8',
	land: '#f4f5f3',
	residential: '#eceeec',
	park: '#c8e8bd',
	water: '#9fd0f3',
	waterLabel: '#3b729f',
	shade: '#aeb5b9',
	paper: '#ffffff',
	roadMajor: '#fbe0a0',
	roadMinor: '#ffffff',
	casing: '#d3d6d6',
	boundary: '#b9aebd',
	building: '#e2e4e3',
	label: '#4a4a4c',
	labelStrong: '#1c1c1e',
	halo: '#ffffff',
	globe: {
		land: '#b1de81',
		water: '#5cb4ee',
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
