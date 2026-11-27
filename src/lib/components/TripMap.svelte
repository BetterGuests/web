<script lang="ts">
	import { onMount } from 'svelte';
	import type { COETMap } from '@coet/map';
	import { Skeleton } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { appleMapPalette, watchSiteTheme } from '#lib/stays/mapPalette.ts';
	import { MAP_MAX_ZOOM, MAP_MIN_ZOOM } from '#lib/stays/mapZoom.ts';
	import { routeBounds } from '#lib/stays/route.ts';
	import type { TripSpot } from '#lib/trips/tripPlaces.svelte.ts';

	let { spots, focused = null }: { spots: readonly TripSpot[]; focused?: string | null } = $props();

	const OVERVIEW = { lat: 30, lon: -95, zoom: 2.6 };
	const SINGLE_SPOT_ZOOM = 9;
	const FIT_MAX_ZOOM = 11;
	const FIT_PADDING = 72;
	const FLY_MS = 900;
	const MAP_FEATURES = { globe: false, terrain: false, hillshade: false };

	let host = $state<HTMLDivElement>();
	let map = $state.raw<COETMap>();
	let failed = $state(false);
	let pins: Record<string, HTMLElement> = {};
	let framedTrips = '';

	function reducedMotion(): boolean {
		return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	}

	function showAll() {
		if (!map || spots.length === 0) return;
		const duration = reducedMotion() ? 0 : FLY_MS;
		const [only] = spots;
		if (spots.length === 1 && only) {
			map.map.easeTo({ center: [only.lon, only.lat], zoom: SINGLE_SPOT_ZOOM, duration });
			return;
		}
		map.map.fitBounds(routeBounds(spots), {
			padding: FIT_PADDING,
			maxZoom: FIT_MAX_ZOOM,
			duration
		});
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
		const label = document.createElement('span');
		label.className = 'trip-pin-label';
		label.textContent = spot.city;
		const year = document.createElement('span');
		year.className = 'trip-pin-year';
		year.textContent = spot.year;
		label.append(document.createElement('br'), year);
		pin.append(photo, label);
		return pin;
	}

	$effect(() => {
		const shown = map;
		if (!shown) return;
		const markers = spots.map((spot, index) => {
			const element = pinElement(spot, index);
			pins[spot.id] = element;
			return shown.addMarker({ lat: spot.lat, lon: spot.lon, element, anchor: 'top' });
		});
		const tripsOnMap = spots.map((spot) => spot.id).join(',');
		if (tripsOnMap !== framedTrips) {
			framedTrips = tripsOnMap;
			showAll();
		}
		return () => {
			for (const marker of markers) marker.remove();
			pins = {};
		};
	});

	$effect(() => {
		if (!map) return;
		for (const spot of spots) pins[spot.id]?.classList.toggle('focused', spot.id === focused);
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
				created = new lib.COETMap(container, {
					...MAP_FEATURES,
					camera: OVERVIEW,
					palette: appleMapPalette(),
					zoomRange: [MAP_MIN_ZOOM, MAP_MAX_ZOOM]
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
	<div class="canvas" bind:this={host} role="application" aria-label="Map of your trips"></div>
	{#if !map && !failed}
		<div class="loading" aria-hidden="true">
			<Skeleton height="100%" radius="var(--bg-radius-card, 24px)" />
		</div>
	{/if}
	{#if failed}
		<p class="note">The map could not load.</p>
	{:else if map}
		<div class="controls">
			<div class="zoom">
				<button type="button" aria-label="Zoom in" onclick={() => map?.zoomBy(1)}>
					<Icon name="plus" size={18} />
				</button>
				<button type="button" aria-label="Zoom out" onclick={() => map?.zoomBy(-1)}>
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
		border-radius: var(--bg-radius-card, 24px);
		background: var(--bg-sunken);
		isolation: isolate;
	}
	.canvas {
		position: absolute;
		inset: 0;
	}
	.loading {
		position: absolute;
		inset: 0;
		z-index: 2;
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
	.map :global(.trip-pin-label) {
		color: var(--bg-ink);
		font-size: 12px;
		font-weight: 500;
		line-height: 1.25;
		text-align: center;
		white-space: nowrap;
	}
	.map :global(.trip-pin-year) {
		color: var(--bg-ink-2);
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
