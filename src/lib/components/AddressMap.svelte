<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import type { COETMap } from '@coet/map';
	import { appleMapPalette, reliefSource, watchSiteTheme } from '#lib/stays/mapPalette.ts';
	import { PIN_ICON } from '#lib/stays/mapPin.ts';
	import '#lib/ui/map-pin.css';

	interface Props {
		latitude: string;
		longitude: string;
		onpick: (latitude: number, longitude: number) => void;
	}

	let { latitude, longitude, onpick }: Props = $props();

	const OVERVIEW = { lat: 39.5, lon: -98.35, zoom: 2.6 };
	const HOME_ZOOM = 16;
	const FLIGHT_SECONDS = 1.1;
	const MAP_FEATURES = { globe: true, atmosphere: false, terrain: false, hillshade: false };

	let host = $state<HTMLDivElement>();
	let map = $state.raw<COETMap>();
	let failed = $state(false);

	const spot = $derived.by(() => {
		if (!latitude.trim() || !longitude.trim()) return null;
		const lat = Number(latitude);
		const lon = Number(longitude);
		return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null;
	});

	$effect(() => {
		if (!map || !spot) return;
		const pin = document.createElement('span');
		pin.className = 'map-pin address-pin';
		pin.innerHTML = PIN_ICON;
		const marker = map.addMarker({ ...spot, element: pin, anchor: 'bottom' });
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const zoom = Math.max(HOME_ZOOM, map.currentCameraPosition().zoom);
		if (reduced) map.jump({ ...spot, zoom });
		else map.fly({ ...spot, zoom }, { duration: FLIGHT_SECONDS });
		return () => {
			marker.remove();
		};
	});

	onMount(() => {
		if (!host) return;
		const container = host;
		let created: COETMap | undefined;
		let disposed = false;
		const scheme = window.matchMedia('(prefers-color-scheme: dark)');
		const repaint = () => {
			created?.setPalette(appleMapPalette());
		};
		const stopThemeWatch = watchSiteTheme(repaint);

		import('@coet/map')
			.then((lib) => {
				if (disposed) return;
				const start = untrack(() => spot);
				created = new lib.COETMap(container, {
					...MAP_FEATURES,
					camera: start ? { ...start, zoom: HOME_ZOOM } : OVERVIEW,
					palette: appleMapPalette(),
					sources: { ...lib.DEFAULT_SOURCES, relief: reliefSource() },
					zoomRange: [2, 18],
					onClick: (hit) => {
						onpick(hit.lat, hit.lon);
					}
				});
				map = created;
				scheme.addEventListener('change', repaint);
			})
			.catch(() => {
				failed = true;
			});

		return () => {
			disposed = true;
			scheme.removeEventListener('change', repaint);
			stopThemeWatch();
			created?.destroy();
		};
	});
</script>

<div class="map">
	<div class="canvas" bind:this={host} role="application" aria-label="Map of your address"></div>
	{#if failed}
		<p>The map could not load.</p>
	{:else if !spot}
		<p>Search, use your location, or tap the map.</p>
	{:else}
		<p>Tap the map to move the pin.</p>
	{/if}
</div>

<style>
	.map {
		position: relative;
		height: 100%;
		min-height: 260px;
		overflow: hidden;
		border-radius: var(--bg-radius-card);
		background: var(--bg-sunken);
		isolation: isolate;
	}
	.canvas {
		position: absolute;
		inset: 0;
	}
	p {
		position: absolute;
		top: 12px;
		left: 50%;
		z-index: 1;
		width: max-content;
		max-width: calc(100% - 24px);
		box-sizing: border-box;
		margin: 0;
		padding: 8px 14px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		font-size: 13px;
		pointer-events: none;
		translate: -50% 0;
	}
	.map :global(.address-pin) {
		pointer-events: none;
	}
	.canvas :global(.maplibregl-canvas-container.maplibregl-interactive),
	.canvas :global(.maplibregl-canvas) {
		cursor: pointer;
	}
	.canvas :global(.maplibregl-canvas-container.maplibregl-interactive:active),
	.canvas :global(.maplibregl-canvas-container.maplibregl-interactive:active .maplibregl-canvas) {
		cursor: grabbing;
	}
</style>
