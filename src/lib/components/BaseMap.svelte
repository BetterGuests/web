<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import type { COETMap } from '@coet/map';
	import { attachGlobeGlow } from '#lib/stays/globeGlow.ts';
	import { appleMapPalette, reliefSource, watchSiteTheme } from '#lib/stays/mapPalette.ts';
	import {
		MAP_MAX_ZOOM,
		MAP_MIN_ZOOM,
		MAP_TRACKPAD_ZOOM_RATE,
		MAP_WHEEL_ZOOM_RATE
	} from '#lib/stays/mapZoom.ts';

	interface Camera {
		lat: number;
		lon: number;
		zoom: number;
		bearing?: number;
		pitch?: number;
	}

	interface Props {
		camera: Camera;
		label: string;
		zoomRange?: [number, number];
		globe?: boolean;
		glow?: boolean;
		buildings?: boolean;
		map?: COETMap;
		element?: HTMLDivElement;
		failed?: boolean;
		drawn?: boolean;
		onready?: (map: COETMap) => void;
	}

	const DRAWN_FALLBACK_MS = 4000;

	let {
		camera,
		label,
		zoomRange = [MAP_MIN_ZOOM, MAP_MAX_ZOOM],
		globe = true,
		glow = globe,
		buildings = false,
		map = $bindable(),
		element = $bindable(),
		failed = $bindable(false),
		drawn = $bindable(false),
		onready
	}: Props = $props();

	onMount(() => {
		if (!element) return;
		const container = element;
		let created: COETMap | undefined;
		let disposed = false;
		let stopGlow: (() => void) | undefined;
		let drawnFallback: ReturnType<typeof setTimeout> | undefined;
		const scheme = window.matchMedia('(prefers-color-scheme: dark)');
		const repaint = () => {
			created?.setPalette(appleMapPalette());
		};
		const stopThemeWatch = watchSiteTheme(repaint);
		scheme.addEventListener('change', repaint);
		const resizing = new ResizeObserver(() => {
			created?.resize();
		});

		import('@coet/map')
			.then((lib) => {
				if (disposed) return;
				const options = untrack(() => ({
					camera,
					palette: appleMapPalette(),
					sources: { ...lib.DEFAULT_SOURCES, relief: reliefSource() },
					globe,
					buildings,
					hillshade: false,
					terrain: false,
					atmosphere: false,
					attributionPosition: 'bottom-right',
					zoomRange
				}));
				created = new lib.COETMap(container, options);
				created.map.scrollZoom.setWheelZoomRate(MAP_WHEEL_ZOOM_RATE);
				created.map.scrollZoom.setZoomRate(MAP_TRACKPAD_ZOOM_RATE);
				if (untrack(() => glow)) stopGlow = attachGlobeGlow(created.map, 'globe-glow');
				resizing.observe(container);
				const markDrawn = () => {
					drawn = true;
				};
				created.map.once('load', markDrawn);
				drawnFallback = setTimeout(markDrawn, DRAWN_FALLBACK_MS);
				onready?.(created);
				map = created;
			})
			.catch(() => {
				failed = true;
			});

		return () => {
			disposed = true;
			clearTimeout(drawnFallback);
			resizing.disconnect();
			stopThemeWatch();
			scheme.removeEventListener('change', repaint);
			stopGlow?.();
			created?.destroy();
		};
	});
</script>

<div bind:this={element} class="base-map" role="application" aria-label={label}></div>

<style>
	.base-map {
		position: absolute;
		inset: 0;
		--globe-halo: rgba(13, 158, 244, 0.26);
		--globe-rim: rgba(255, 255, 255, 0.6);
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='light'])) .base-map {
			--globe-halo: rgba(86, 140, 255, 0.3);
			--globe-rim: rgba(150, 196, 255, 0.4);
		}
	}
	:global(:root[data-theme='dark']) .base-map {
		--globe-halo: rgba(86, 140, 255, 0.3);
		--globe-rim: rgba(150, 196, 255, 0.4);
	}
	.base-map :global(.globe-glow) {
		position: absolute;
		top: 0;
		left: 0;
		border-radius: 50%;
		box-shadow:
			0 0 56px 10px var(--globe-halo),
			inset 0 0 28px 4px var(--globe-rim);
		pointer-events: none;
		will-change: transform;
	}
</style>
