import type { MapPalette } from '#lib/stays/types.ts';

const APPLE_LIGHT: MapPalette = {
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

const APPLE_DARK: MapPalette = {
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
	halo: '#1c1c1e',
	globe: {
		land: '#2f6f62',
		water: '#0f2149',
		park: '#245f55',
		relief: { 'raster-brightness-max': 0.7, 'raster-contrast': 0.1 },
		reliefTint: 0.5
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

export function appleMapPalette(): MapPalette {
	const forced = document.documentElement.dataset.theme;
	const dark =
		forced === 'dark' || (forced !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
	return dark ? APPLE_DARK : APPLE_LIGHT;
}

export function watchSiteTheme(onChange: () => void): () => void {
	const watcher = new MutationObserver(onChange);
	watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
	return () => {
		watcher.disconnect();
	};
}
