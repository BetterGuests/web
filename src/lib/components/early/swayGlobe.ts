import type { Map as MapLibreMap } from 'maplibre-gl';

const SWAY_DEGREES = 8;
const LEG_MS = 9000;
const USER_INPUT_EVENTS = ['mousedown', 'touchstart', 'keydown'] as const;

export function swayGlobe(map: MapLibreMap): () => void {
	const home = map.getCenter();
	let direction = 1;
	let stopped = matchMedia('(prefers-reduced-motion: reduce)').matches;

	function leg() {
		if (stopped) return;
		direction = -direction;
		map.easeTo({
			center: [home.lng + direction * SWAY_DEGREES, home.lat],
			duration: LEG_MS,
			easing: (t) => (1 - Math.cos(Math.PI * t)) / 2
		});
		void map.once('moveend', leg);
	}

	function stop() {
		if (stopped) return;
		stopped = true;
		map.stop();
	}

	const canvas = map.getCanvasContainer();
	for (const type of USER_INPUT_EVENTS) canvas.addEventListener(type, stop, { capture: true });
	leg();

	return () => {
		stop();
		for (const type of USER_INPUT_EVENTS) {
			canvas.removeEventListener(type, stop, { capture: true });
		}
	};
}
