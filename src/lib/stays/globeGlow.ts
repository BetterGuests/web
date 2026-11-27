import type { Map as MapLibreMap } from 'maplibre-gl';

const TILE_SIZE = 512;
const GLOW_FULL_UNTIL_ZOOM = 3;
const GLOW_GONE_AT_ZOOM = 5;

export function globeRadiusPixels(zoom: number, latitude: number) {
	const worldSize = TILE_SIZE * 2 ** zoom;
	return worldSize / (2 * Math.PI) / Math.cos((latitude * Math.PI) / 180);
}

const MAPLIBRE_DEFAULT_FOV_DEGREES = (2 * Math.atan(1 / 3) * 180) / Math.PI;

function cameraToSurfaceForHeight(viewHeight: number, fovDegrees: number) {
	return viewHeight / 2 / Math.tan((fovDegrees * Math.PI) / 360);
}

export function zoomForVisibleGlobeRadius(
	visibleRadius: number,
	latitude: number,
	viewHeight: number,
	fovDegrees = MAPLIBRE_DEFAULT_FOV_DEGREES
) {
	const distance = cameraToSurfaceForHeight(viewHeight, fovDegrees);
	const radius =
		(visibleRadius ** 2 + visibleRadius * Math.sqrt(visibleRadius ** 2 + distance ** 2)) / distance;
	return Math.log2((radius * 2 * Math.PI * Math.cos((latitude * Math.PI) / 180)) / TILE_SIZE);
}

export function visibleGlobeRadius(radius: number, cameraToSurface: number) {
	const cameraToCenter = cameraToSurface + radius;
	return (cameraToSurface * radius) / Math.sqrt(cameraToCenter ** 2 - radius ** 2);
}

function cameraToSurfacePixels(map: MapLibreMap) {
	return cameraToSurfaceForHeight(map.getContainer().clientHeight, map.getVerticalFieldOfView());
}

function glowOpacity(zoom: number) {
	const progress = (zoom - GLOW_FULL_UNTIL_ZOOM) / (GLOW_GONE_AT_ZOOM - GLOW_FULL_UNTIL_ZOOM);
	return 1 - Math.min(1, Math.max(0, progress));
}

export function attachGlobeGlow(map: MapLibreMap, className: string): () => void {
	const glow = document.createElement('div');
	glow.className = className;
	glow.setAttribute('aria-hidden', 'true');
	map.getCanvas().after(glow);

	function place() {
		const center = map.getCenter();
		const zoom = map.getZoom();
		const opacity = glowOpacity(zoom);
		glow.style.opacity = String(opacity);
		if (opacity === 0) return;
		const radius = visibleGlobeRadius(
			globeRadiusPixels(zoom, center.lat),
			cameraToSurfacePixels(map)
		);
		const point = map.project(center);
		glow.style.width = `${radius * 2}px`;
		glow.style.height = `${radius * 2}px`;
		glow.style.transform = `translate(${point.x - radius}px, ${point.y - radius}px)`;
	}

	map.on('move', place);
	map.on('resize', place);
	place();

	return () => {
		map.off('move', place);
		map.off('resize', place);
		glow.remove();
	};
}
