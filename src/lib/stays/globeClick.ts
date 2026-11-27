import type { Map as MapLibreMap } from 'maplibre-gl';

const GLOBE_EDGE_TOLERANCE_PX = 2;
const CLICK_SLOP_PX = 6;

export function pointIsOnGlobe(map: MapLibreMap, clientX: number, clientY: number): boolean {
	const bounds = map.getContainer().getBoundingClientRect();
	const x = clientX - bounds.left;
	const y = clientY - bounds.top;
	const back = map.project(map.unproject([x, y]));
	return Math.hypot(back.x - x, back.y - y) <= GLOBE_EDGE_TOLERANCE_PX;
}

export function onClickOutsideGlobe(map: MapLibreMap, clickedOutside: () => void): () => void {
	let pressed: PointerEvent | undefined;

	function press(event: PointerEvent) {
		pressed = event;
	}

	function click(event: MouseEvent) {
		const start = pressed;
		pressed = undefined;
		if (!start || !(start.target instanceof Element)) return;
		if (Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > CLICK_SLOP_PX) {
			return;
		}
		if (map.getContainer().contains(start.target)) {
			if (start.target.closest('.maplibregl-marker')) return;
			const onCanvas = start.target === map.getCanvas();
			if (onCanvas && pointIsOnGlobe(map, start.clientX, start.clientY)) return;
		}
		clickedOutside();
	}

	document.addEventListener('pointerdown', press, { capture: true });
	document.addEventListener('click', click, { capture: true });
	return () => {
		document.removeEventListener('pointerdown', press, { capture: true });
		document.removeEventListener('click', click, { capture: true });
	};
}
