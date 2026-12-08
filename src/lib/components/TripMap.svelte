<script lang="ts">
	import type { COETMap } from '@coet/map';
	import type { LngLatLike } from 'maplibre-gl';
	import { untrack } from 'svelte';
	import { Skeleton } from '#lib/brand/index.ts';
	import BaseMap from '#lib/components/BaseMap.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { zoomForVisibleGlobeRadius } from '#lib/stays/globeGlow.ts';
	import { SPIN_MAX_ZOOM, spinGlobe, type GlobeSpin } from '#lib/stays/globeSpin.ts';
	import { MAP_MIN_ZOOM } from '#lib/stays/mapZoom.ts';
	import { routeBounds } from '#lib/stays/route.ts';
	import type { TripSpot } from '#lib/trips/tripPlaces.svelte.ts';

	interface Props {
		spots: readonly TripSpot[];
		focused?: string | null;
		insetTop?: number;
		insetBottom?: number;
		bleed?: boolean;
	}

	let { spots, focused = null, insetTop = 0, insetBottom = 0, bleed = false }: Props = $props();

	const GLOBE = { lat: 20, lon: -95 };
	const GLOBE_FILL = 0.98;
	const GLOBE_START_ZOOM = MAP_MIN_ZOOM + 0.15;
	const SINGLE_SPOT_ZOOM = 9;
	const FIT_MAX_ZOOM = 11;
	const FIT_PADDING = 72;
	const FLY_MS = 2200;
	const SPOTS_SETTLE_MS = 250;
	const INSET_EASE_MS = 320;

	let map = $state.raw<COETMap>();
	let failed = $state(false);
	let drawn = $state(false);
	let pins: Record<string, HTMLElement> = {};
	let framedTrips = '';
	let facingTrips = false;
	let spin: GlobeSpin | undefined;

	const camera = { ...GLOBE, zoom: GLOBE_START_ZOOM, bearing: 0, pitch: 0 };
	const tripsOnMap = $derived(spots.map((spot) => spot.id).join(','));

	function reducedMotion(): boolean {
		return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	}

	function padding() {
		return { top: insetTop, bottom: insetBottom, left: 0, right: 0 };
	}

	function globeFitZoom(shown: COETMap): number {
		const canvas = shown.map.getContainer();
		const height = Math.max(1, canvas.clientHeight - insetTop - insetBottom);
		const width = Math.max(1, canvas.clientWidth);
		return zoomForVisibleGlobeRadius(
			(Math.min(width, height) * GLOBE_FILL) / 2,
			GLOBE.lat,
			canvas.clientHeight
		);
	}

	function frame(shown: COETMap, target: { lat: number; lon: number; zoom: number }) {
		const center: [number, number] = [target.lon, target.lat];
		const zoom = Math.max(target.zoom, globeFitZoom(shown));
		if (!facingTrips) shown.map.jumpTo({ center });
		facingTrips = true;
		shown.map.easeTo({
			center,
			zoom,
			bearing: 0,
			pitch: 0,
			duration: reducedMotion() ? 0 : FLY_MS
		});
	}

	function centerPoint(center: LngLatLike): [number, number] {
		if (Array.isArray(center)) return [center[0], center[1]];
		return 'lng' in center ? [center.lng, center.lat] : [center.lon, center.lat];
	}

	function showAll() {
		if (!map || spots.length === 0) return;
		spin?.stop();
		const [only] = spots;
		if (spots.length === 1 && only) {
			frame(map, { lat: only.lat, lon: only.lon, zoom: SINGLE_SPOT_ZOOM });
			return;
		}
		const fitted = map.map.cameraForBounds(routeBounds(spots), { padding: FIT_PADDING });
		if (!fitted?.center || fitted.zoom === undefined) return;
		const [lon, lat] = centerPoint(fitted.center);
		frame(map, { lat, lon, zoom: Math.min(fitted.zoom, FIT_MAX_ZOOM) });
	}

	function tiltFor(index: number): string {
		return index % 2 === 0 ? '-10deg' : '10deg';
	}

	function pinElement(spot: TripSpot, index: number): HTMLElement {
		const pin = document.createElement('a');
		pin.className = 'trip-pin';
		pin.href = spot.href;
		pin.draggable = false;
		pin.setAttribute('aria-label', `Open your ${spot.city} trip, ${spot.year}`);
		pin.style.setProperty('--tilt', tiltFor(index));
		const photo = document.createElement('span');
		photo.className = 'trip-pin-photo';
		if (spot.coverUrl) {
			const image = document.createElement('img');
			image.src = spot.coverUrl;
			image.alt = '';
			image.decoding = 'async';
			image.draggable = false;
			photo.append(image);
		}
		pin.append(photo);
		return pin;
	}

	$effect(() => {
		const shown = map;
		if (!shown) return;
		untrack(() => {
			shown.map.setPadding(padding());
			const fit = globeFitZoom(shown);
			shown.map.setMinZoom(Math.min(MAP_MIN_ZOOM, fit));
			shown.map.jumpTo({ zoom: fit });
		});
		const spinning = spinGlobe(shown.map);
		spin = spinning;
		return () => {
			spinning.stop();
			spin = undefined;
			framedTrips = '';
			facingTrips = false;
		};
	});

	$effect(() => {
		const shown = map;
		const next = { top: insetTop, bottom: insetBottom };
		if (!shown) return;
		const current = shown.map.getPadding();
		const fit = globeFitZoom(shown);
		const atGlobe = framedTrips === '' && shown.map.getZoom() <= SPIN_MAX_ZOOM;
		const zoomed = atGlobe && Math.abs(shown.map.getZoom() - fit) > 0.01;
		if (current.top === next.top && current.bottom === next.bottom && !zoomed) return;
		shown.map.setMinZoom(Math.min(MAP_MIN_ZOOM, fit));
		shown.map.easeTo({
			padding: padding(),
			...(zoomed ? { zoom: fit } : {}),
			duration: reducedMotion() ? 0 : INSET_EASE_MS
		});
	});

	$effect(() => {
		const shown = map;
		if (!shown) return;
		const markers = spots.map((spot, index) => {
			const element = pinElement(spot, index);
			pins[spot.id] = element;
			return shown.addMarker({ lat: spot.lat, lon: spot.lon, element, anchor: 'top' });
		});
		return () => {
			for (const marker of markers) marker.remove();
			pins = {};
		};
	});

	$effect(() => {
		if (!map) return;
		framedTrips = tripsOnMap;
		const settled = setTimeout(showAll, SPOTS_SETTLE_MS);
		return () => {
			clearTimeout(settled);
		};
	});

	$effect(() => {
		if (!map) return;
		for (const spot of spots) pins[spot.id]?.classList.toggle('focused', spot.id === focused);
	});

	function zoom(step: number) {
		map?.zoomBy(step);
	}
</script>

<div class="map" class:bleed>
	<BaseMap {camera} label="Map of your trips" buildings bind:map bind:failed bind:drawn />
	{#if !failed}
		<div class="loading" class:gone={drawn} aria-hidden="true">
			<Skeleton height="100%" radius="var(--bg-radius-card)" />
		</div>
	{/if}
	{#if failed}
		<p class="note">The map could not load.</p>
	{:else if map}
		<div class="controls">
			<div class="zoom">
				<button
					type="button"
					aria-label="Zoom in"
					onclick={() => {
						zoom(1);
					}}
				>
					<Icon name="plus" size={18} />
				</button>
				<button
					type="button"
					aria-label="Zoom out"
					onclick={() => {
						zoom(-1);
					}}
				>
					<span class="minus" aria-hidden="true"></span>
				</button>
			</div>
			<button
				type="button"
				class="solo"
				aria-label="Show all trips"
				disabled={spots.length === 0}
				onclick={showAll}
			>
				<Icon name="locate" size={18} />
			</button>
		</div>
	{/if}
</div>

<style>
	.map {
		position: relative;
		height: 100%;
		overflow: hidden;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		isolation: isolate;
	}
	.map.bleed {
		border-radius: 0;
	}
	.loading {
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
		transition: opacity 250ms ease-out;
	}
	.loading.gone {
		opacity: 0;
	}
	.note {
		position: absolute;
		top: 16px;
		left: 50%;
		z-index: 1;
		margin: 0;
		padding: 8px 14px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		border: 1px solid var(--bg-hairline);
		font-size: 13px;
		translate: -50% 0;
	}
	.controls {
		position: absolute;
		top: 16px;
		right: 16px;
		z-index: 1;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.zoom {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border-radius: var(--bg-radius-pill);
		border: 1px solid var(--bg-hairline);
		background: var(--bg-card);
	}
	.zoom button + button {
		border-top: 1px solid var(--bg-hairline);
	}
	button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		background: var(--bg-card);
		color: var(--bg-ink);
		cursor: pointer;
		transition: background 150ms ease-out;
	}
	button:hover {
		background: var(--bg-sunken);
	}
	button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	button:disabled {
		color: var(--bg-ink-2);
		cursor: default;
	}
	.solo {
		border: 1px solid var(--bg-hairline);
		border-radius: 50%;
	}
	.minus {
		width: 14px;
		height: 2px;
		border-radius: 1px;
		background: currentColor;
	}
	.map :global(.trip-pin) {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		color: inherit;
		text-decoration: none;
		cursor: pointer;
		translate: 0 -20px;
	}
	.map :global(.trip-pin:focus-visible) {
		outline: none;
	}
	.map :global(.trip-pin:focus-visible .trip-pin-photo) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.map :global(.trip-pin-photo) {
		display: block;
		width: 36px;
		height: 36px;
		overflow: hidden;
		border: 2px solid #fff;
		border-radius: 10px;
		background: var(--bg-sunken);
		transition:
			rotate var(--bg-hover-time, 200ms) var(--bg-hover-ease, ease-out),
			scale var(--bg-hover-time, 200ms) var(--bg-hover-ease, ease-out);
	}
	.map :global(.trip-pin-photo img) {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.map :global(.trip-pin:hover),
	.map :global(.trip-pin.focused) {
		z-index: 2;
	}
	.map :global(.trip-pin:hover .trip-pin-photo),
	.map :global(.trip-pin:focus-visible .trip-pin-photo),
	.map :global(.trip-pin.focused .trip-pin-photo) {
		rotate: var(--tilt);
		scale: 1.3;
	}
	.map :global(.maplibregl-ctrl-attrib.maplibregl-compact) {
		margin: 0 0 12px 12px;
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
	@media (prefers-reduced-motion: reduce) {
		.map :global(.trip-pin-photo) {
			transition: none;
		}
	}
</style>
