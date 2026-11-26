<script lang="ts">
	import { onMount } from 'svelte';
	import type { COETMap } from '@coet/map';
	import type { CityPoint } from '#lib/admin/userMap.ts';
	import { keysInView } from '#lib/admin/view.ts';
	import { appleMapPalette } from '#lib/stays/mapPalette.ts';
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
	}

	let {
		points,
		live = new Set(),
		padding = { top: 0, right: 0, bottom: 0, left: 0 },
		onview
	}: Props = $props();

	const GLOBE_CAMERA = { lat: 20, lon: -95, zoom: MAP_MIN_ZOOM + 0.15, bearing: 0, pitch: 0 };
	const SMALLEST_BUBBLE = 26;
	const BUBBLE_GROWTH = 10;
	const LABELLED_POINTS = 6;
	const SPIN_DEGREES_PER_SECOND = 1.5;
	const FILTER_FROM_ZOOM = MAP_MIN_ZOOM + 0.75;
	const CITY_ZOOM = 6;
	const FLIGHT_SECONDS = 1.2;

	let host = $state<HTMLDivElement>();
	let map = $state.raw<COETMap>();
	let failed = $state(false);
	let autoSpin = $state(false);
	let hovering = $state(false);
	const spinning = $derived(autoSpin && !hovering);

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
		report();
		watched.on('moveend', report);
		return () => {
			watched.off('moveend', report);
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
		const resizing = new ResizeObserver(() => {
			created?.resize();
		});

		import('@coet/map')
			.then((lib) => {
				if (disposed) return;
				const options = {
					camera: GLOBE_CAMERA,
					palette: appleMapPalette(),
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
			scheme.removeEventListener('change', repaint);
			created?.destroy();
		};
	});
</script>

<div
	class="map"
	role="presentation"
	onpointerenter={() => {
		hovering = true;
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
		overflow: hidden;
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
