import type { COETMap } from '@coet/map';
import type { GeoJSONSource } from 'maplibre-gl';
import { TONE_COLORS, beamElement, greatCircle } from '#lib/admin/globeEffects.ts';
import { exampleJoinAt, exampleJoinMessage } from '#lib/gate/exampleJoins.ts';
import { showToast } from '#lib/ui/toast.svelte.ts';

const SOURCE = 'bg-example-joins';
const FIRST_DELAY_MS = 900;
const EVERY_MS = 4800;
const ARC_DRAW_MS = 1400;
const ARC_LIFE_MS = 2800;
const BEAM_LIFE_MS = 2200;
const TOAST_MS = 2800;

function ensureLayer({ map }: COETMap): GeoJSONSource | undefined {
	if (!map.getSource(SOURCE)) {
		if (!map.isStyleLoaded()) return undefined;
		map.addSource(SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
		map.addLayer({
			id: SOURCE,
			type: 'line',
			source: SOURCE,
			layout: { 'line-cap': 'round', 'line-join': 'round' },
			paint: { 'line-color': TONE_COLORS.member, 'line-width': 2.5, 'line-blur': 0.6 }
		});
	}
	return map.getSource<GeoJSONSource>(SOURCE);
}

export function loopExampleJoins(globe: COETMap): () => void {
	let turn = 0;
	let frame = 0;
	const timers = new Set<ReturnType<typeof setTimeout>>();
	const markers = new Set<{ remove: () => void }>();

	const later = (ms: number, run: () => void) => {
		const timer = setTimeout(() => {
			timers.delete(timer);
			run();
		}, ms);
		timers.add(timer);
	};

	function draw(coordinates: [number, number][]) {
		void ensureLayer(globe)?.setData({
			type: 'FeatureCollection',
			features:
				coordinates.length < 2
					? []
					: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } }]
		});
	}

	function play() {
		if (document.hidden) {
			later(EVERY_MS, play);
			return;
		}
		const { join, from } = exampleJoinAt(turn);
		turn += 1;
		const path = greatCircle(from, join);
		const started = performance.now();
		const grow = (time: number) => {
			const drawn = Math.min(1, (time - started) / ARC_DRAW_MS);
			draw(path.slice(0, Math.ceil(path.length * drawn)));
			if (drawn < 1) frame = requestAnimationFrame(grow);
		};
		frame = requestAnimationFrame(grow);
		later(ARC_DRAW_MS, () => {
			const marker = globe.addMarker({
				lat: join.lat,
				lon: join.lon,
				element: beamElement('member', true),
				anchor: 'bottom'
			});
			markers.add(marker);
			showToast(exampleJoinMessage(join), {
				tone: 'info',
				ms: TOAST_MS,
				image: '/icons/leather-suitcase.png',
				check: true
			});
			later(BEAM_LIFE_MS, () => {
				marker.remove();
				markers.delete(marker);
			});
		});
		later(ARC_LIFE_MS, () => {
			draw([]);
		});
		later(EVERY_MS, play);
	}

	later(FIRST_DELAY_MS, play);

	return () => {
		cancelAnimationFrame(frame);
		for (const timer of timers) clearTimeout(timer);
		for (const marker of markers) marker.remove();
		if (globe.map.getSource(SOURCE)) draw([]);
	};
}
