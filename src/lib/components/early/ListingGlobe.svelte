<script lang="ts">
	import type { COETMap } from '@coet/map';
	import { page } from '$app/state';
	import BaseMap from '#lib/components/BaseMap.svelte';
	import { addListingPins, loadGlobePills } from '#lib/components/early/listingPins.ts';
	import { swayGlobe } from '#lib/components/early/swayGlobe.ts';
	import type { GlobePill } from '#lib/gate/globePills.ts';
	import { zoomForVisibleGlobeRadius } from '#lib/stays/globeGlow.ts';

	const VIEW = { lat: 10, lon: -92 };
	const GLOW_ROOM_PX = 80;
	const SMALLEST_RADIUS_PX = 230;
	const LARGEST_RADIUS_PX = 540;
	const PRELOAD_MARGIN = '240px';

	let frame = $state<HTMLDivElement>();
	let size = $state<{ width: number; radius: number }>();
	let globe = $state<COETMap>();
	let pills = $state<GlobePill[]>([]);
	let stopSway: (() => void) | undefined;

	$effect(() => {
		if (!frame) return;
		const target = frame;
		const watcher = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				watcher.disconnect();
				const width = target.clientWidth;
				size = {
					width,
					radius: Math.min(Math.max(width / 2, SMALLEST_RADIUS_PX), LARGEST_RADIUS_PX)
				};
				void loadGlobePills(String(page.data.apiBaseUrl)).then(
					(loaded) => {
						pills = loaded;
					},
					() => undefined
				);
			},
			{ rootMargin: PRELOAD_MARGIN }
		);
		watcher.observe(target);
		return () => {
			watcher.disconnect();
			stopSway?.();
		};
	});

	$effect(() => {
		if (!globe || pills.length === 0) return;
		return addListingPins(globe, pills, () => {
			stopSway?.();
		});
	});

	const height = $derived(size ? size.radius + GLOW_ROOM_PX : undefined);

	function zoomToFit(radius: number) {
		return zoomForVisibleGlobeRadius(radius, VIEW.lat, (radius + GLOW_ROOM_PX) * 2);
	}

	function start(created: COETMap) {
		const { map } = created;
		for (const handler of [
			map.scrollZoom,
			map.boxZoom,
			map.dragRotate,
			map.doubleClickZoom,
			map.touchZoomRotate,
			map.touchPitch
		]) {
			handler.disable();
		}
		stopSway = swayGlobe(map);
		globe = created;
	}
</script>

<div bind:this={frame} class="half" style:height={height ? `${height}px` : undefined}>
	{#if size}
		<div class="whole">
			<BaseMap
				camera={{ ...VIEW, zoom: zoomToFit(size.radius) }}
				zoomRange={[Math.min(0, zoomToFit(size.radius)), 6]}
				label="A globe of places listed on Better Guests. Drag to turn it."
				onready={start}
			/>
		</div>
	{/if}
</div>

<style>
	.half {
		position: relative;
		width: 100%;
		height: clamp(300px, 52vw, 620px);
		clip-path: inset(-120px -120px 0);
	}
	.whole {
		position: absolute;
		inset: 0 -80px auto;
		height: 200%;
	}
	.half :global(canvas) {
		cursor: grab;
	}
	.half :global(canvas:active) {
		cursor: grabbing;
	}
	.half :global(.maplibregl-canvas-container),
	.half :global(.maplibregl-canvas) {
		touch-action: pan-y !important;
	}
	.half :global(.maplibregl-ctrl-bottom-right) {
		right: 80px;
		bottom: 50%;
	}
	.half :global(.listing-pill) {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 38px;
		padding: 0 14px 0 4px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		font-size: 14px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		cursor: grab;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		transition: scale var(--bg-hover-time) var(--bg-hover-ease);
	}
	.half :global(.listing-pill img) {
		width: 30px;
		height: 30px;
		border-radius: 50%;
		object-fit: cover;
	}
	.half :global(.listing-pill:active) {
		scale: 1.08;
		cursor: grabbing;
	}
	.half :global(.listing-pill:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
</style>
