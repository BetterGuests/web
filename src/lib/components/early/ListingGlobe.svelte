<script lang="ts">
	import type { COETMap } from '@coet/map';
	import { page } from '$app/state';
	import { prefersReducedMotion } from '#lib/brand/index.ts';
	import BaseMap from '#lib/components/BaseMap.svelte';
	import { loopExampleJoins } from '#lib/components/early/joinLoop.ts';
	import { addListingPins, loadGlobePills } from '#lib/components/early/listingPins.ts';
	import type { GlobePill } from '#lib/gate/globePills.ts';
	import { zoomForVisibleGlobeRadius } from '#lib/stays/globeGlow.ts';
	import { spinGlobe, type GlobeSpin } from '#lib/stays/globeSpin.ts';
	import { holdToDrag } from '#lib/ui/holdToDrag.ts';

	const VIEW = { lat: 10, lon: -92 };
	const GLOW_ROOM_PX = 80;
	const SMALLEST_RADIUS_PX = 230;
	const LARGEST_RADIUS_PX = 540;
	const PRELOAD_MARGIN = '240px';
	const WATCHED_SHARE = 0.6;
	const HOLD_BUZZ_MS = 12;
	const SPIN_RESUME_MS = 1200;

	let frame = $state<HTMLDivElement>();
	let size = $state<{ width: number; radius: number }>();
	let globe = $state<COETMap>();
	let pills = $state<GlobePill[]>([]);
	let watching = $state(false);
	let holding = $state(false);
	let spin: GlobeSpin | undefined;

	$effect(() => {
		if (!globe) return;
		const started = spinGlobe(globe.map, SPIN_RESUME_MS);
		spin = started;
		return () => {
			started.stop();
		};
	});

	function turnSideways(dx: number) {
		if (!globe || !size) return;
		const degreesPerPixel = 180 / (Math.PI * size.radius);
		const { lng } = globe.map.getCenter();
		globe.map.setCenter([lng - dx * degreesPerPixel, VIEW.lat]);
	}

	$effect(() => {
		if (!globe || !matchMedia('(pointer: coarse)').matches) return;
		const { map } = globe;
		map.dragPan.disable();
		return holdToDrag(map.getCanvasContainer(), {
			onmove: turnSideways,
			onhold: (held) => {
				holding = held;
				if (held) spin?.hold();
				else spin?.release();
				if (held && 'vibrate' in navigator) navigator.vibrate(HOLD_BUZZ_MS);
			}
		});
	});

	$effect(() => {
		if (!frame) return;
		const watcher = new IntersectionObserver(
			(entries) => {
				watching = entries.some((entry) => entry.isIntersecting);
			},
			{ threshold: WATCHED_SHARE }
		);
		watcher.observe(frame);
		return () => {
			watcher.disconnect();
		};
	});

	$effect(() => {
		if (!globe || !watching || prefersReducedMotion()) return;
		return loopExampleJoins(globe);
	});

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
		};
	});

	$effect(() => {
		if (!globe || pills.length === 0) return;
		return addListingPins(globe, pills);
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
		globe = created;
	}
</script>

<div bind:this={frame} class="half" class:holding style:height={height ? `${height}px` : undefined}>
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
	.half {
		-webkit-touch-callout: none;
		-webkit-user-select: none;
		user-select: none;
	}
	.half :global(canvas) {
		cursor: grab;
		-webkit-tap-highlight-color: transparent;
	}
	@media (prefers-reduced-motion: no-preference) {
		.whole {
			transition: scale var(--bg-card-time) var(--bg-card-ease);
		}
	}
	.holding .whole {
		scale: 1.025;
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
		user-select: none;
		-webkit-user-select: none;
	}
	.half :global(.listing-pill img) {
		width: 30px;
		height: 30px;
		border-radius: 50%;
		object-fit: cover;
	}
	.half :global(.event-beam) {
		position: relative;
		width: 2px;
		height: 96px;
		pointer-events: none;
	}
	.half :global(.event-line) {
		position: absolute;
		inset: 0;
		border-radius: 2px;
		background: linear-gradient(to top, var(--tone), transparent);
		box-shadow: 0 0 10px var(--tone);
		transform-origin: bottom;
		animation: event-rise 2.2s ease-out forwards;
	}
	.half :global(.event-ring) {
		position: absolute;
		bottom: -7px;
		left: -6px;
		width: 14px;
		height: 14px;
		border: 2px solid var(--tone);
		border-radius: 50%;
		animation: event-ring 2.2s ease-out forwards;
	}
	.half :global(.event-burst) {
		position: absolute;
		top: 0;
		left: 1px;
	}
	.half :global(.event-burst span) {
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
		.half :global(.event-line),
		.half :global(.event-burst span) {
			display: none;
		}
		.half :global(.event-ring) {
			animation: event-fade 2.2s ease-out forwards;
		}
	}
	@keyframes event-fade {
		to {
			opacity: 0;
		}
	}
</style>
