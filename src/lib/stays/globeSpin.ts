import type { Map as MapLibreMap } from 'maplibre-gl';

export const SPIN_DEGREES_PER_SECOND = 1;
export const SPIN_MAX_ZOOM = 3.5;
const LEG_SECONDS = 20;
const RESUME_AFTER_MS = 4000;
const LEG_END_TOLERANCE_MS = 100;
const USER_INPUT_EVENTS = ['mousedown', 'touchstart', 'wheel'] as const;

export interface GlobeSpin {
	hold: () => void;
	release: () => void;
	stop: () => void;
}

export function spinGlobe(map: MapLibreMap): GlobeSpin {
	let legEndsAt = 0;
	let held = false;
	let stopped = false;
	let resumeTimer: ReturnType<typeof setTimeout> | undefined;

	const spinning = () => legEndsAt > 0;

	function leg() {
		if (stopped || held || spinning() || map.getZoom() > SPIN_MAX_ZOOM) return;
		if (map.isMoving()) {
			resumeLater();
			return;
		}
		const { lng, lat } = map.getCenter();
		legEndsAt = performance.now() + LEG_SECONDS * 1000;
		map.easeTo({
			center: [lng + SPIN_DEGREES_PER_SECOND * LEG_SECONDS, lat],
			duration: LEG_SECONDS * 1000,
			easing: (t) => t,
			essential: true
		});
	}

	function resumeLater() {
		clearTimeout(resumeTimer);
		resumeTimer = setTimeout(leg, RESUME_AFTER_MS);
	}

	function halt() {
		if (!spinning()) return;
		legEndsAt = 0;
		map.stop();
	}

	function interrupt() {
		halt();
		resumeLater();
	}

	function onMoveEnd() {
		if (!spinning()) {
			resumeLater();
			return;
		}
		const finished = performance.now() >= legEndsAt - LEG_END_TOLERANCE_MS;
		legEndsAt = 0;
		if (finished) leg();
		else resumeLater();
	}

	if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
		return { hold: () => undefined, release: () => undefined, stop: () => undefined };
	}

	map.on('moveend', onMoveEnd);
	for (const type of USER_INPUT_EVENTS) map.on(type, interrupt);
	leg();

	return {
		hold() {
			held = true;
			clearTimeout(resumeTimer);
			halt();
		},
		release() {
			held = false;
			resumeLater();
		},
		stop() {
			stopped = true;
			clearTimeout(resumeTimer);
			map.off('moveend', onMoveEnd);
			for (const type of USER_INPUT_EVENTS) map.off(type, interrupt);
			halt();
		}
	};
}
