<script lang="ts">
	import type { COETMap } from '@coet/map';
	import BaseMap from '#lib/components/BaseMap.svelte';
	import { PIN_ICON } from '#lib/stays/mapPin.ts';
	import { MAP_MAX_ZOOM } from '#lib/stays/mapZoom.ts';
	import { routeBounds } from '#lib/stays/route.ts';
	import type { LatLon, NearbyPlace } from '#lib/stays/types.ts';
	import { prefersReducedMotion } from '#lib/ui/motion.ts';
	import '#lib/ui/map-pin.css';

	interface Props {
		home: LatLon;
		places?: readonly NearbyPlace[];
		selected?: string;
		insetLeft?: number;
		insetBottom?: number;
		onpick?: (place: NearbyPlace) => void;
	}

	let {
		home,
		places = [],
		selected = '',
		insetLeft = 0,
		insetBottom = 0,
		onpick
	}: Props = $props();

	const HOME_ZOOM = 14;
	const MIN_ZOOM = 9;
	const FIT_MAX_ZOOM = 15;
	const FIT_MARGIN = 72;
	const MOVE_MS = 700;

	let map = $state.raw<COETMap>();

	const padding = () => ({
		top: FIT_MARGIN,
		right: FIT_MARGIN,
		bottom: insetBottom + FIT_MARGIN,
		left: insetLeft + FIT_MARGIN
	});

	$effect(() => {
		const shown = map;
		if (!shown) return;
		const label = document.createElement('span');
		label.className = 'your-stay';
		label.textContent = 'Your stay';
		const marker = shown.addMarker({ ...home, element: label, anchor: 'bottom' });
		return () => {
			marker.remove();
		};
	});

	$effect(() => {
		const shown = map;
		if (!shown) return;
		const markers = places.map((place) => {
			const pin = document.createElement('button');
			pin.type = 'button';
			pin.className = place.id === selected ? 'map-pin active' : 'map-pin';
			pin.innerHTML = PIN_ICON;
			pin.setAttribute('aria-label', place.name);
			pin.addEventListener('click', () => onpick?.(place));
			return shown.addMarker({ lat: place.lat, lon: place.lon, element: pin, anchor: 'bottom' });
		});
		return () => {
			for (const marker of markers) marker.remove();
		};
	});

	$effect(() => {
		const shown = map;
		if (!shown) return;
		const duration = prefersReducedMotion() ? 0 : MOVE_MS;
		const around = padding();
		if (places.length === 0) {
			shown.map.easeTo({
				center: [home.lon, home.lat],
				zoom: HOME_ZOOM,
				padding: around,
				duration
			});
			return;
		}
		shown.map.setPadding({ top: 0, right: 0, bottom: 0, left: 0 });
		shown.map.fitBounds(routeBounds([home, ...places]), {
			padding: around,
			maxZoom: FIT_MAX_ZOOM,
			duration
		});
	});
</script>

<BaseMap
	camera={{ ...home, zoom: HOME_ZOOM }}
	label="Map around your stay"
	zoomRange={[MIN_ZOOM, MAP_MAX_ZOOM]}
	globe={false}
	bind:map
/>

<style>
	:global(.your-stay) {
		padding: 8px 14px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ink);
		color: var(--bg-ground);
		font-size: 13px;
		font-weight: 600;
		white-space: nowrap;
		box-shadow: var(--bg-shadow-floating);
	}
</style>
