<script lang="ts">
	import { onMount } from 'svelte';
	import type { COETMap } from '@coet/map';
	import type { GeoJSONSource } from 'maplibre-gl';
	import {
		beamElement,
		greatCircle,
		TONE_COLORS,
		type GlobeEffect
	} from '#lib/admin/globeEffects.ts';
	import type { CityPoint } from '#lib/admin/userMap.ts';
	import { keysInView } from '#lib/admin/view.ts';
	import { appleMapPalette, reliefSource, watchSiteTheme } from '#lib/stays/mapPalette.ts';
	import {
		MAP_MAX_ZOOM,
		MAP_MIN_ZOOM,
		MAP_TRACKPAD_ZOOM_RATE,
		MAP_WHEEL_ZOOM_RATE
	} from '#lib/stays/mapZoom.ts';

	interface Padding {
		top: number;
		right: number;
		bottom: number;
		left: number;
	}

	interface Props {
		points: readonly CityPoint[];
		live?: ReadonlySet<string>;
		padding?: Padding;
		onview: (keysInView: ReadonlySet<string> | null) => void;
		celebrate?: (effect: GlobeEffect) => void;
	}

	let {
		points,
		live = new Set(),
		padding = { top: 0, right: 0, bottom: 0, left: 0 },
		onview,
		celebrate = $bindable()
	}: Props = $props();

	const GLOBE_CAMERA = { lat: 20, lon: -95, zoom: MAP_MIN_ZOOM + 0.15, bearing: 0, pitch: 0 };
	const SMALLEST_BUBBLE = 26;
	const BUBBLE_GROWTH = 10;
	const LABELLED_POINTS = 6;
	const SPIN_DEGREES_PER_SECOND = 1.5;
	const FILTER_FROM_ZOOM = MAP_MIN_ZOOM + 0.75;
	const CITY_ZOOM = 6;
	const FLIGHT_SECONDS = 1.2;
	const ARC_SOURCE = 'bg-event-arcs';
	const ARC_DRAW_MS = 1400;
	const ARC_HOLD_MS = 500;
	const ARC_FADE_MS = 900;
	const BEAM_LIFE_MS = 2200;

	interface Arc {
		readonly coordinates: [number, number][];
		readonly color: string;
		readonly started: number;
	}

	let arcs: Arc[] = [];
	let arcFrame = 0;

	let host = $state<HTMLDivElement>();
	let map = $state.raw<COETMap>();
	let failed = $state(false);
	let autoSpin = $state(false);
	let hovering = $state(false);
	const spinning = $derived(autoSpin && !hovering);

	const GLOBE_EDGE_TOLERANCE_PX = 2;

	function pointerIsOnGlobe(event: PointerEvent): boolean {
		if (!map || !host) return false;
		const bounds = host.getBoundingClientRect();
		const x = event.clientX - bounds.left;
		const y = event.clientY - bounds.top;
		const surface = map.map.unproject([x, y]);
		const back = map.map.project(surface);
		return Math.hypot(back.x - x, back.y - y) <= GLOBE_EDGE_TOLERANCE_PX;
	}

	function flyTo(position: { lat: number; lon: number; zoom: number }) {
		if (!map) return;
		autoSpin = false;
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduced) map.jump(position);
		else map.fly(position, { duration: FLIGHT_SECONDS });
	}

	function reportView() {
		if (!map || !host) return;
		const placed = map;
		const camera = placed.currentCameraPosition();
		if (camera.zoom < FILTER_FROM_ZOOM) {
			onview(null);
			return;
		}
		onview(
			keysInView(points, camera, (spot) => placed.project(spot.lat, spot.lon), {
				left: padding.left,
				top: padding.top,
				right: host.clientWidth - padding.right,
				bottom: host.clientHeight - padding.bottom
			})
		);
	}

	$effect(() => {
		if (!map) return;
		const watched = map.map;
		const report = () => {
			reportView();
		};
		const holdStillWhenZoomedIn = () => {
			if (watched.getZoom() > GLOBE_CAMERA.zoom) autoSpin = false;
		};
		report();
		watched.on('moveend', report);
		watched.on('zoomend', holdStillWhenZoomedIn);
		return () => {
			watched.off('moveend', report);
			watched.off('zoomend', holdStillWhenZoomedIn);
		};
	});

	function bubbleSize(count: number): number {
		return Math.round(SMALLEST_BUBBLE + BUBBLE_GROWTH * Math.log2(count));
	}

	function markerFor(point: CityPoint, labelled: boolean): HTMLElement {
		const people = point.members.length === 1 ? 'member' : 'members';
		const place = point.city ? `${point.city}, ${point.countryName}` : point.countryName;
		const holder = document.createElement('div');
		const marker = document.createElement('div');
		marker.className = 'user-marker';

		const bubble = document.createElement('button');
		bubble.type = 'button';
		bubble.className = 'user-bubble';
		bubble.classList.toggle('live', live.has(point.key));
		bubble.textContent = String(point.members.length);
		bubble.setAttribute('aria-label', `${place}: ${point.members.length} ${people}`);
		bubble.title = place;
		const size = `${bubbleSize(point.members.length)}px`;
		bubble.style.width = size;
		bubble.style.height = size;
		bubble.addEventListener('click', (event) => {
			event.stopPropagation();
			flyTo({ ...point.spot, zoom: CITY_ZOOM });
		});
		marker.append(bubble);

		if (labelled) {
			const label = document.createElement('span');
			label.className = 'user-label';
			const name = document.createElement('strong');
			name.textContent = (point.city || point.countryName).toLowerCase();
			const detail = document.createElement('span');
			detail.textContent = point.city
				? point.countryName.toLowerCase()
				: `${point.members.length} ${people}`;
			label.append(name, detail);
			marker.append(label);
		}
		holder.append(marker);
		return holder;
	}

	$effect(() => {
		if (!map) return;
		const placed = map;
		const markers = points.map((point, index) =>
			placed.addMarker({
				...point.spot,
				element: markerFor(point, index < LABELLED_POINTS),
				anchor: 'center'
			})
		);
		return () => {
			for (const marker of markers) marker.remove();
		};
	});

	$effect(() => {
		map?.map.setPadding({ ...padding });
	});

	$effect(() => {
		if (!map || !spinning) return;
		const turning = map;
		let frame = 0;
		let last = performance.now();
		const turn = (time: number) => {
			const camera = turning.currentCameraPosition();
			turning.jump({
				...camera,
				lon: camera.lon + ((time - last) / 1000) * SPIN_DEGREES_PER_SECOND
			});
			last = time;
			frame = requestAnimationFrame(turn);
		};
		frame = requestAnimationFrame(turn);
		return () => {
			cancelAnimationFrame(frame);
		};
	});

	function arcFeatures(time: number) {
		return arcs.map((arc) => {
			const age = time - arc.started;
			const drawn = Math.min(1, age / ARC_DRAW_MS);
			const fading = Math.max(0, age - ARC_DRAW_MS - ARC_HOLD_MS) / ARC_FADE_MS;
			const count = Math.max(2, Math.ceil(arc.coordinates.length * drawn));
			return {
				type: 'Feature' as const,
				properties: { color: arc.color, opacity: Math.max(0, 1 - fading) },
				geometry: { type: 'LineString' as const, coordinates: arc.coordinates.slice(0, count) }
			};
		});
	}

	function ensureArcLayer() {
		const style = map?.map;
		if (!style?.isStyleLoaded() || style.getSource(ARC_SOURCE)) return;
		style.addSource(ARC_SOURCE, {
			type: 'geojson',
			data: { type: 'FeatureCollection', features: [] }
		});
		style.addLayer({
			id: ARC_SOURCE,
			type: 'line',
			source: ARC_SOURCE,
			layout: { 'line-cap': 'round', 'line-join': 'round' },
			paint: {
				'line-color': ['get', 'color'],
				'line-opacity': ['get', 'opacity'],
				'line-width': 2.5,
				'line-blur': 0.6
			}
		});
	}

	function drawArcs(time: number) {
		const lifetime = ARC_DRAW_MS + ARC_HOLD_MS + ARC_FADE_MS;
		arcs = arcs.filter((arc) => time - arc.started < lifetime);
		ensureArcLayer();
		void map?.map
			.getSource<GeoJSONSource>(ARC_SOURCE)
			?.setData({ type: 'FeatureCollection', features: arcFeatures(time) });
		arcFrame = arcs.length ? requestAnimationFrame(drawArcs) : 0;
	}

	function showBeam(effect: GlobeEffect) {
		if (!map) return;
		const marker = map.addMarker({
			...effect.to,
			element: beamElement(effect.tone, effect.firework),
			anchor: 'bottom'
		});
		setTimeout(() => {
			marker.remove();
		}, BEAM_LIFE_MS);
	}

	function play(effect: GlobeEffect) {
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!effect.from || reduced) {
			showBeam(effect);
			return;
		}
		arcs = [
			...arcs,
			{
				coordinates: greatCircle(effect.from, effect.to),
				color: TONE_COLORS[effect.tone],
				started: performance.now()
			}
		];
		if (!arcFrame) arcFrame = requestAnimationFrame(drawArcs);
		setTimeout(() => {
			showBeam(effect);
		}, ARC_DRAW_MS);
	}

	$effect(() => {
		if (!map) return;
		const styled = map.map;
		celebrate = play;
		styled.on('styledata', ensureArcLayer);
		return () => {
			styled.off('styledata', ensureArcLayer);
			cancelAnimationFrame(arcFrame);
			arcFrame = 0;
			celebrate = undefined;
		};
	});

	onMount(() => {
		if (!host) return;
		const container = host;
		let created: COETMap | undefined;
		let disposed = false;
		const scheme = window.matchMedia('(prefers-color-scheme: dark)');
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
		const repaint = () => {
			created?.setPalette(appleMapPalette());
		};
		const stopThemeWatch = watchSiteTheme(repaint);
		const resizing = new ResizeObserver(() => {
			created?.resize();
		});

		import('@coet/map')
			.then((lib) => {
				if (disposed) return;
				const options = {
					camera: GLOBE_CAMERA,
					palette: appleMapPalette(),
					sources: { ...lib.DEFAULT_SOURCES, relief: reliefSource() },
					hillshade: false,
					terrain: false,
					buildings: false,
					atmosphere: false,
					attributionPosition: 'bottom-right',
					zoomRange: [MAP_MIN_ZOOM, MAP_MAX_ZOOM] satisfies [number, number]
				};
				created = new lib.COETMap(container, options);
				created.map.scrollZoom.setWheelZoomRate(MAP_WHEEL_ZOOM_RATE);
				created.map.scrollZoom.setZoomRate(MAP_TRACKPAD_ZOOM_RATE);
				map = created;
				resizing.observe(container);
				autoSpin = !reduced.matches;
				scheme.addEventListener('change', repaint);
			})
			.catch(() => {
				failed = true;
			});

		return () => {
			disposed = true;
			resizing.disconnect();
			stopThemeWatch();
			scheme.removeEventListener('change', repaint);
			created?.destroy();
		};
	});
</script>

<div
	class="map"
	role="presentation"
	onpointermove={(event) => {
		hovering = pointerIsOnGlobe(event);
	}}
	onpointerleave={() => {
		hovering = false;
	}}
>
	<div class="canvas" bind:this={host} role="application" aria-label="Globe of members"></div>
	{#if failed}
		<p>The map could not load.</p>
	{/if}
</div>

<style>
	.map {
		--live: #23a55a;
		position: relative;
		width: 100%;
		height: 100%;
		overflow: visible;
		background: var(--bg-ground);
		isolation: isolate;
	}
	.canvas {
		position: absolute;
		inset: 0;
	}
	p {
		position: absolute;
		top: 50%;
		left: 50%;
		z-index: 1;
		margin: 0;
		padding: 8px 14px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		font-size: 13px;
		translate: -50% -50%;
	}
	.map :global(.maplibregl-ctrl-attrib.maplibregl-compact) {
		margin: 0 8px 8px 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: none;
		color: var(--bg-ink-3);
	}
	.map :global(.maplibregl-ctrl-attrib.maplibregl-compact a) {
		color: inherit;
		text-decoration: underline;
	}
	.map :global(.maplibregl-ctrl-attrib-button) {
		background-color: var(--bg-ink-3);
		background-image: none;
		-webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='12' cy='12' r='8.5'/%3E%3Cpath d='M12 11v5'/%3E%3Ccircle cx='12' cy='8' r='.6' fill='black'/%3E%3C/svg%3E")
			center / 20px no-repeat;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='12' cy='12' r='8.5'/%3E%3Cpath d='M12 11v5'/%3E%3Ccircle cx='12' cy='8' r='.6' fill='black'/%3E%3C/svg%3E")
			center / 20px no-repeat;
	}
	.map :global(.user-marker) {
		display: grid;
		place-items: center;
	}
	.map :global(.user-bubble) {
		position: relative;
		display: grid;
		place-items: center;
		box-sizing: border-box;
		padding: 0;
		border: 2px solid var(--bg-card);
		border-radius: 50%;
		background: var(--bg-primary);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-on-primary);
		font-family: var(--bg-sans);
		font-size: 12px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
		transition: scale var(--bg-hover-time) var(--bg-hover-ease);
	}
	.map :global(.user-bubble:hover) {
		scale: 1.08;
	}
	.map :global(.user-bubble:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.map :global(.user-bubble.live)::after {
		position: absolute;
		inset: -6px;
		border: 2px solid var(--live);
		border-radius: 50%;
		content: '';
		pointer-events: none;
	}
	.map :global(.user-label) {
		position: absolute;
		top: 50%;
		left: calc(100% + 10px);
		display: flex;
		flex-direction: column;
		width: max-content;
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		font-size: 13px;
		line-height: 1.2;
		pointer-events: none;
		text-shadow: 0 1px 6px var(--bg-ground);
		translate: 0 -50%;
	}
	.map :global(.user-label strong) {
		font-weight: 500;
	}
	.map :global(.user-label span) {
		color: var(--bg-ink-3);
		font-size: 11px;
	}
	.map :global(.event-beam) {
		position: relative;
		width: 2px;
		height: 96px;
		pointer-events: none;
	}
	.map :global(.event-line) {
		position: absolute;
		inset: 0;
		border-radius: 2px;
		background: linear-gradient(to top, var(--tone), transparent);
		box-shadow: 0 0 10px var(--tone);
		transform-origin: bottom;
		animation: event-rise 2.2s ease-out forwards;
	}
	.map :global(.event-ring) {
		position: absolute;
		bottom: -7px;
		left: -6px;
		width: 14px;
		height: 14px;
		border: 2px solid var(--tone);
		border-radius: 50%;
		animation: event-ring 2.2s ease-out forwards;
	}
	.map :global(.event-burst) {
		position: absolute;
		top: 0;
		left: 1px;
	}
	.map :global(.event-burst span) {
		position: absolute;
		width: 4px;
		height: 4px;
		margin: -2px;
		border-radius: 50%;
		background: var(--tone);
		box-shadow: 0 0 6px var(--tone);
		opacity: 0;
		animation: event-spark 1.1s 0.7s ease-out forwards;
	}
	@keyframes event-rise {
		0% {
			opacity: 1;
			scale: 1 0;
		}
		35% {
			scale: 1 1;
		}
		70% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			scale: 1 1;
		}
	}
	@keyframes event-ring {
		from {
			opacity: 1;
			scale: 0.4;
		}
		to {
			opacity: 0;
			scale: 2.6;
		}
	}
	@keyframes event-spark {
		0% {
			opacity: 1;
			transform: rotate(var(--turn)) translateY(0);
		}
		100% {
			opacity: 0;
			transform: rotate(var(--turn)) translateY(-34px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.map :global(.event-line),
		.map :global(.event-burst span) {
			display: none;
		}
		.map :global(.event-ring) {
			animation: event-fade 2.2s ease-out forwards;
		}
	}
	@keyframes event-fade {
		to {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.map :global(.user-bubble.live)::after {
			animation: live-ring 2s ease-out infinite;
		}
	}
	@keyframes live-ring {
		from {
			opacity: 0.9;
			scale: 0.8;
		}
		to {
			opacity: 0;
			scale: 1.6;
		}
	}
</style>
