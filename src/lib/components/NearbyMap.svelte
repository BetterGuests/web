<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { fade } from 'svelte/transition';
	import type { COETMap } from '@coet/map';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import appleMapsIcon from '#lib/assets/apple-maps.png';
	import googleMapsIcon from '#lib/assets/google-maps.png';
	import Icon from '#lib/components/Icon.svelte';
	import { debounce } from '#lib/ui/debounce.ts';
	import { motionMs, smoothHeight } from '#lib/ui/motion.ts';
	import { watchKeyboardInset } from '#lib/ui/keyboardInset.ts';
	import { LOCATION_SECTION, useListingReturn } from '#lib/stays/listingReturn.ts';
	import { MAP_MAX_ZOOM, MAP_TRACKPAD_ZOOM_RATE, MAP_WHEEL_ZOOM_RATE } from '#lib/stays/mapZoom.ts';
	import { appleMapPalette, watchSiteTheme } from '#lib/stays/mapPalette.ts';
	import { PIN_ICON } from '#lib/stays/mapPin.ts';
	import '#lib/ui/map-pin.css';
	import { MapTilt } from '#lib/stays/mapTilt.svelte.ts';
	import { formatMiles } from '#lib/stays/geo.ts';
	import { appleMapsUrl, googleMapsUrl } from '#lib/stays/mapLinks.ts';
	import { NEARBY_MIN_QUERY_LENGTH, searchNearby } from '#lib/stays/nearby.ts';
	import {
		fetchRoute,
		formatMinutes,
		routeBounds,
		routeLine,
		partialRoute,
		routeMidpoint,
		ROUTE_COLOR,
		straightRoute
	} from '#lib/stays/route.ts';
	import type { LatLon, NearbyPlace, Stay } from '#lib/stays/types.ts';

	const HOME_ZOOM = 14.5;
	const HOME_PITCH = 0.55;
	const MIN_ZOOM = 7;
	const FLY_SECONDS = 1.2;
	const ROUTE_PAUSE_MS = 700;
	const ROUTE_DRAW_MS = 1100;
	const PLACE_ZOOM = 16;
	const TOOLTIP_CARET_PX = 6;
	const NARROW_VIEWPORT_PX = 720;
	const ROUTE_PADDING = { top: 96, right: 56, bottom: 232, left: 56 };
	const ROUTE_PADDING_NARROW = { top: 128, right: 32, bottom: 200, left: 32 };
	const QUICK_SEARCHES = [
		{ label: 'Restaurants', color: '#e8590c', icon: 'restaurant' },
		{ label: 'Coffee', color: '#9a6b45', icon: 'coffee' },
		{ label: 'Drinks', color: '#9c36b5', icon: 'drinks' },
		{ label: 'Groceries', color: '#2f9e44', icon: 'groceries' },
		{ label: 'Pharmacy', color: '#e03131', icon: 'pharmacy' },
		{ label: 'Gas', color: '#1c7ed6', icon: 'gas' }
	] as const;
	const PLACES_CREDIT =
		'Places by <a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer">Geoapify</a>';
	const HOUSE_ICON =
		'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3.2 2.8 11.1a.8.8 0 0 0 .5 1.4H5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-7.5h1.7a.8.8 0 0 0 .5-1.4z"/></svg>';

	interface Props {
		stay: Stay;
		embedded?: boolean;
	}

	let { stay, embedded = false }: Props = $props();
	const origin = $derived({ lat: stay.lat, lon: stay.lon });
	const home = $derived({ lat: stay.lat, lon: stay.lon, zoom: HOME_ZOOM, pitch: HOME_PITCH });

	let mapEl = $state<HTMLElement>();
	let searchHeight = $state(0);
	let coetMap = $state<COETMap>();
	const tilt = new MapTilt();
	const narrow = new MediaQuery(`max-width: ${NARROW_VIEWPORT_PX}px`, false);
	const backToListing = useListingReturn(() => ({
		path: resolve('/stays/[id]', { id: stay.id }),
		section: LOCATION_SECTION
	}));
	let inputEl = $state<HTMLInputElement>();
	let searching = $state(false);
	let keyboardHeight = $state(0);

	let text = $state('');
	let query = $state('');
	let results = $state<NearbyPlace[]>([]);
	let status = $state<'idle' | 'loading' | 'done' | 'error'>('idle');
	let selectedId = $state<string | null>(null);
	const cache: Record<string, NearbyPlace[]> = {};
	let inflight: AbortController | undefined;
	let routing: AbortController | undefined;
	let route = $state<LatLon[] | null>(null);
	let driveSeconds = $state<number | null>(null);
	let drawn = $state<LatLon[] | null>(null);
	let routeShown = false;
	let resultsOpen = $state(true);
	const selectedPlace = $derived(results.find((place) => place.id === selectedId));
	const listShown = $derived(resultsOpen && text.trim().length >= NEARBY_MIN_QUERY_LENGTH);
	const typing = $derived(narrow.current && searching);
	const expanded = $derived(embedded && narrow.current && page.state.nearbyMap === stay.id);
	const previewing = $derived(embedded && narrow.current && !expanded);
	let wasExpanded = false;
	const cardInSheet = $derived(narrow.current && selectedPlace !== undefined && !listShown);
	const sheeted = $derived(narrow.current && (searching || listShown));
	const open = $derived(searching || listShown);
	const docked = $derived(embedded && !narrow.current);

	const commitQuery = debounce((value: string) => {
		query = value.trim();
	});

	$effect(() => {
		commitQuery(text);
		return commitQuery.cancel;
	});

	$effect(() => {
		const term = query;
		inflight?.abort();
		if (term.length < NEARBY_MIN_QUERY_LENGTH) {
			results = [];
			status = 'idle';
			return;
		}
		const key = `${stay.id}:${term.toLowerCase()}`;
		const cached = cache[key];
		if (cached) {
			results = cached;
			status = 'done';
			return;
		}
		const controller = new AbortController();
		inflight = controller;
		status = 'loading';
		searchNearby(term, origin, stay.id, controller.signal)
			.then((places) => {
				if (controller.signal.aborted) return;
				cache[key] = places;
				results = places;
				status = 'done';
			})
			.catch(() => {
				if (controller.signal.aborted) return;
				results = [];
				status = 'error';
			});
		return () => {
			controller.abort();
		};
	});

	$effect(() => {
		if (!typing) return;
		const stop = watchKeyboardInset((inset) => (keyboardHeight = inset));
		return () => {
			stop();
			keyboardHeight = 0;
		};
	});

	$effect(() => {
		if (wasExpanded && !expanded) untrack(returnToSection);
		wasExpanded = expanded;
		if (!expanded) return;
		const root = document.documentElement;
		const overflow = root.style.overflow;
		root.style.overflow = 'hidden';
		return () => {
			root.style.overflow = overflow;
		};
	});

	$effect(() => {
		const instance = coetMap;
		if (!instance) return;
		const placed: ReturnType<COETMap['addMarker']>[] = [];
		const chosen = selectedPlace;
		for (const place of chosen ? [chosen] : results) {
			const dot = document.createElement('button');
			dot.type = 'button';
			dot.className = chosen ? 'map-pin active' : 'map-pin';
			dot.innerHTML = PIN_ICON;
			dot.setAttribute('aria-label', place.name);
			dot.addEventListener('click', () => {
				choose(place);
			});
			placed.push(
				instance.addMarker({ lat: place.lat, lon: place.lon, element: dot, anchor: 'bottom' })
			);
		}
		return () => {
			for (const marker of placed) marker.remove();
		};
	});

	$effect(() => {
		const instance = coetMap;
		if (!instance) return;
		const { map } = instance;
		const handlers = [
			map.dragPan,
			map.touchZoomRotate,
			map.touchPitch,
			map.doubleClickZoom,
			map.dragRotate
		];
		for (const handler of handlers) {
			if (previewing) handler.disable();
			else handler.enable();
		}
	});

	$effect(() => {
		const instance = coetMap;
		if (!instance) return;
		const points = drawn;
		if (!points && !routeShown) return;
		routeShown = points !== null;
		instance.setOverlays(points ? [{ id: 'route', type: 'line', data: routeLine(points) }] : []);
	});

	$effect(() => {
		const instance = coetMap;
		const points = route;
		const seconds = driveSeconds;
		if (!instance || !points || seconds === null) return;
		const tip = document.createElement('div');
		tip.className = 'drive-time';
		tip.style.setProperty('--route-color', ROUTE_COLOR);
		tip.setAttribute('role', 'status');
		tip.textContent = formatMinutes(seconds);
		const marker = instance.addMarker({
			...routeMidpoint(points),
			element: tip,
			anchor: 'bottom',
			offset: [0, -TOOLTIP_CARET_PX]
		});
		return () => {
			marker.remove();
		};
	});

	function fitRoute(points: readonly LatLon[]) {
		const padding = window.innerWidth <= NARROW_VIEWPORT_PX ? ROUTE_PADDING_NARROW : ROUTE_PADDING;
		coetMap?.map.fitBounds(routeBounds(points), {
			padding,
			maxZoom: PLACE_ZOOM,
			bearing: 0,
			pitch: 0,
			duration: FLY_SECONDS * 1000,
			essential: true
		});
	}

	function wait(ms: number) {
		return new Promise<void>((done) => setTimeout(done, ms));
	}

	function drawRoute(points: LatLon[], signal: AbortSignal) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			drawn = points;
			return Promise.resolve();
		}
		return new Promise<void>((done) => {
			const began = performance.now();
			const step = (now: number) => {
				if (signal.aborted) {
					done();
					return;
				}
				const t = Math.min(1, (now - began) / ROUTE_DRAW_MS);
				drawn = partialRoute(points, 1 - (1 - t) ** 3);
				if (t < 1) requestAnimationFrame(step);
				else done();
			};
			requestAnimationFrame(step);
		});
	}

	function clearRoute() {
		routing?.abort();
		route = null;
		drawn = null;
		driveSeconds = null;
		selectedId = null;
	}

	function choose(place: NearbyPlace) {
		endSearch();
		selectedId = place.id;
		resultsOpen = false;
		routing?.abort();
		const controller = new AbortController();
		routing = controller;
		const { signal } = controller;
		fitRoute(straightRoute(origin, place));
		void Promise.all([
			fetchRoute(origin, place, signal).catch(() => null),
			wait(ROUTE_PAUSE_MS)
		]).then(async ([found]) => {
			if (signal.aborted || !found) return;
			const { points } = found;
			route = points;
			fitRoute(points);
			await drawRoute(points, signal);
			// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- drawRoute awaits, so the request can be aborted meanwhile
			if (!signal.aborted) driveSeconds = found.durationSeconds;
		});
	}

	function recenter() {
		clearRoute();
		coetMap?.fly(home, { duration: FLY_SECONDS, altitudeStyle: 'overviewFirst' });
	}

	function clearSearch() {
		text = '';
		clearRoute();
		inputEl?.focus();
	}

	function startSearch() {
		resultsOpen = true;
		if (searching) return;
		searching = true;
		if (embedded && narrow.current && !expanded) expand();
	}

	async function openSearch() {
		startSearch();
		await tick();
		inputEl?.focus();
	}

	function expand() {
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(page.url.href, { state: { ...page.state, nearbyMap: stay.id }, shallow: true });
	}

	function collapse() {
		window.history.back();
	}

	function returnToSection() {
		endSearch();
		resultsOpen = false;
		requestAnimationFrame(() => {
			document.getElementById(LOCATION_SECTION)?.scrollIntoView({ block: 'start' });
		});
	}

	function endSearch() {
		searching = false;
		inputEl?.blur();
	}

	function cancelSearch() {
		endSearch();
		resultsOpen = false;
		if (expanded) collapse();
	}

	async function searchAgain() {
		clearRoute();
		resultsOpen = true;
		await tick();
		inputEl?.focus();
	}

	function quickSearch(label: string) {
		commitQuery.cancel();
		clearRoute();
		text = label;
		query = label;
		startSearch();
		endSearch();
	}

	function submitSearch(event: SubmitEvent) {
		event.preventDefault();
		commitQuery.cancel();
		query = text.trim();
		endSearch();
	}

	function onSearchKey(event: KeyboardEvent) {
		if (event.key === 'Escape') cancelSearch();
	}

	function onSearchInput() {
		resultsOpen = true;
		if (selectedId) clearRoute();
	}

	onMount(() => {
		let cancelled = false;
		const scheme = window.matchMedia('(prefers-color-scheme: dark)');
		const repaint = () => {
			coetMap?.setPalette(appleMapPalette());
		};
		const stopThemeWatch = watchSiteTheme(repaint);
		scheme.addEventListener('change', repaint);
		void import('@coet/map').then((lib) => {
			if (cancelled || !mapEl) return;
			const options = {
				camera: { lat: stay.lat, lon: stay.lon, zoom: HOME_ZOOM, bearing: 0, pitch: HOME_PITCH },
				palette: appleMapPalette(),
				credits: PLACES_CREDIT,
				globe: false,
				terrain: false,
				hillshade: false,
				zoomRange: [MIN_ZOOM, MAP_MAX_ZOOM] satisfies [number, number]
			};
			const instance = new lib.COETMap(mapEl, options);
			instance.map.scrollZoom.setWheelZoomRate(MAP_WHEEL_ZOOM_RATE);
			instance.map.scrollZoom.setZoomRate(MAP_TRACKPAD_ZOOM_RATE);
			const house = document.createElement('span');
			house.className = 'house';
			house.innerHTML = HOUSE_ICON;
			instance.addMarker({ lat: stay.lat, lon: stay.lon, element: house, anchor: 'center' });
			tilt.attach(instance);
			coetMap = instance;
		});
		return () => {
			cancelled = true;
			inflight?.abort();
			routing?.abort();
			scheme.removeEventListener('change', repaint);
			stopThemeWatch();
			coetMap?.destroy();
		};
	});
</script>

{#snippet placeLinks(place: NearbyPlace)}
	<!-- eslint-disable svelte/no-navigation-without-resolve -->
	<div class="place-links">
		<a href={appleMapsUrl(origin, place)} target="_blank" rel="noopener noreferrer">
			<img src={appleMapsIcon} alt="" width="24" height="24" style:--tilt="-10deg" />
			Apple Maps
		</a>
		<a href={googleMapsUrl(origin, place)} target="_blank" rel="noopener noreferrer">
			<img src={googleMapsIcon} alt="" width="24" height="24" style:--tilt="10deg" />
			Google Maps
		</a>
	</div>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{/snippet}

{#snippet placeText(place: NearbyPlace)}
	<div class="place-text">
		<strong>{place.name}</strong>
		<span>{formatMiles(place.distanceKm)} from {stay.title}</span>
	</div>
{/snippet}

{#if expanded}
	<div class="placeholder" aria-hidden="true"></div>
{/if}

<div
	class="page"
	class:embedded
	class:expanded
	class:typing
	style:--search-height="{cardInSheet ? searchHeight : 0}px"
	style:--search-clearance="{cardInSheet ? 0 : 126}px"
	style:--keyboard-height="{keyboardHeight}px"
>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
	<div
		bind:this={mapEl}
		class="map"
		role="application"
		aria-label="Map around {stay.title}"
		onpointerdown={endSearch}
		onclick={() => {
			if (previewing) expand();
		}}
	></div>
	{#if previewing}
		<span class="explore-hint" aria-hidden="true">Tap to explore</span>
	{/if}
	{#if !coetMap}
		<div class="map-skeleton" aria-hidden="true"></div>
	{/if}

	<header class="bar">
		{#if expanded}
			<button type="button" class="back control collapse" onclick={collapse}>
				<Icon name="arrow" size={16} />
				Back to stay
			</button>
		{:else if embedded}
			<a class="back expand" href={resolve('/map/[stayId]', { stayId: stay.id })}>
				<Icon name="area" size={16} />
				Expand map
			</a>
		{:else}
			<a class="back" href={resolve('/stays/[id]', { id: stay.id })} onclick={backToListing}>
				<Icon name="arrow" size={16} />
				Back to stay
			</a>
		{/if}
		{#if embedded && !open}
			<button
				type="button"
				class="back control search-pill"
				transition:fade={{ duration: motionMs(140) }}
				onclick={openSearch}
			>
				<Icon name="search" size={16} />
				Search
			</button>
		{/if}
		<div class="actions">
			{#if tilt.offered}
				<button
					type="button"
					class="back control tilt"
					aria-label={tilt.tilted ? 'Switch to 2D' : 'Switch to 3D'}
					aria-pressed={tilt.tilted}
					onclick={tilt.toggle}
				>
					<Icon name="cube" size={18} />
					<span>{tilt.tilted ? '2D' : '3D'}</span>
				</button>
			{/if}
			<button type="button" class="back control" onclick={recenter}>Recenter</button>
		</div>
	</header>

	{#if cardInSheet && selectedPlace}
		<div class="place-sheet" bind:offsetHeight={searchHeight}>
			<div class="sheet-place" role="group" aria-label="Directions to {selectedPlace.name}">
				<div class="sheet-place-head">
					{@render placeText(selectedPlace)}
					<button type="button" class="clear" aria-label="Back to search" onclick={searchAgain}>
						<Icon name="close" size={14} />
					</button>
				</div>
				{@render placeLinks(selectedPlace)}
			</div>
		</div>
	{:else}
		<div class="search" class:sheeted class:open>
			<div class="sheet-body" use:smoothHeight>
				<div class="sheet-track">
					<form class="query" role="search" onsubmit={submitSearch}>
						<label class="field">
							<Icon name="search" size={18} />
							<input
								bind:this={inputEl}
								type="search"
								placeholder="Search nearby"
								autocomplete="off"
								autocapitalize="off"
								enterkeyhint="search"
								spellcheck="true"
								aria-controls={listShown ? 'nearby-results' : undefined}
								bind:value={text}
								oninput={onSearchInput}
								onfocus={startSearch}
								onkeydown={onSearchKey}
							/>
							{#if text}
								<button type="button" class="clear" aria-label="Clear search" onclick={clearSearch}>
									<Icon name="close" size={14} />
								</button>
							{/if}
						</label>
						{#if typing || (docked && open)}
							<button type="button" class="cancel" onclick={cancelSearch}>Cancel</button>
						{/if}
					</form>

					{#if !listShown && !(docked && selectedPlace)}
						<div class="quick" role="group" aria-label="Quick searches">
							{#each QUICK_SEARCHES as { label, icon, color } (label)}
								<button
									type="button"
									class="chip"
									onclick={() => {
										quickSearch(label);
									}}
								>
									<span class="chip-icon" style:color><Icon name={icon} size={20} /></span>
									{label}
								</button>
							{/each}
						</div>
					{/if}

					{#if listShown}
						<ul id="nearby-results" class="results" aria-busy={status === 'loading'}>
							{#if status === 'loading' || (status === 'idle' && text.trim() !== query)}
								{#each [1, 2, 3] as n (n)}
									<li class="skeleton-row" aria-hidden="true">
										<span class="skeleton-line w1"></span>
										<span class="skeleton-line w2"></span>
									</li>
								{/each}
							{:else if status === 'error'}
								<li class="note">
									Search is unavailable. Check your connection, then search again.
								</li>
							{:else if results.length === 0}
								<li class="note">No results</li>
							{:else}
								{#each results as place (place.id)}
									<li>
										<button
											type="button"
											class="result"
											class:selected={place.id === selectedId}
											onclick={() => {
												choose(place);
											}}
										>
											<span class="result-text">
												<span class="result-name">{place.name}</span>
												{#if place.detail}<span class="result-detail">{place.detail}</span>{/if}
											</span>
											<span class="result-distance">{formatMiles(place.distanceKm)}</span>
										</button>
									</li>
								{/each}
							{/if}
						</ul>
					{/if}
				</div>
			</div>
		</div>
	{/if}

	{#if selectedPlace && !listShown && !narrow.current}
		<div class="place-card" role="group" aria-label="Directions to {selectedPlace.name}">
			{@render placeText(selectedPlace)}
			{@render placeLinks(selectedPlace)}
		</div>
	{/if}
</div>

<style>
	.page {
		position: relative;
		height: 100dvh;
		overflow: hidden;
	}
	.page.embedded,
	.placeholder {
		height: 640px;
	}
	.page.embedded {
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		isolation: isolate;
	}
	.map,
	.map-skeleton {
		position: absolute;
		inset: 0;
	}
	.page.embedded .map :global(.maplibregl-canvas-container),
	.page.embedded .map :global(.maplibregl-canvas) {
		touch-action: auto;
	}
	.explore-hint {
		position: absolute;
		top: 12px;
		left: 12px;
		z-index: 1;
		padding: 8px 14px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font-size: 13px;
		font-weight: 500;
		pointer-events: none;
	}
	@media (min-width: 721px) {
		.explore-hint {
			display: none;
		}
	}
	.map-skeleton {
		background: var(--bg-sunken);
	}
	.page:not(.embedded),
	.page.expanded {
		--safe-top: env(safe-area-inset-top);
	}
	.bar {
		transition: opacity 160ms var(--ease-out);
		position: absolute;
		top: 16px;
		left: 16px;
		right: 16px;
		z-index: 2;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		pointer-events: none;
	}
	.bar > :global(*) {
		pointer-events: auto;
	}
	.back {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 44px;
		padding: 0 18px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font-size: 14px;
		font-weight: 500;
		text-decoration: none;
	}
	.actions {
		display: flex;
		gap: 8px;
		margin-left: auto;
	}
	.search-pill {
		display: none;
	}
	.control {
		border: 0;
		font-family: inherit;
		cursor: pointer;
	}
	a.back:not(.expand) :global(svg),
	.collapse :global(svg) {
		transform: rotate(-135deg);
	}
	.tilt :global(svg) {
		display: none;
	}
	.back:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	.search {
		position: absolute;
		top: 12px;
		left: 50%;
		z-index: 2;
		width: min(420px, calc(100% - 420px));
		transform: translateX(-50%);
	}
	.sheet-body,
	.sheet-track {
		display: contents;
	}
	.query {
		display: flex;
		align-items: center;
		gap: 4px;
	}
	.field {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 10px;
		height: 52px;
		padding: 0 16px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink-2);
	}
	.field input {
		flex: 1;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		-webkit-appearance: none;
		appearance: none;
	}
	.field input:focus {
		outline: none;
	}
	.field input::-webkit-search-cancel-button {
		display: none;
	}
	.quick {
		display: flex;
		gap: 8px;
		margin-top: 8px;
		padding: 2px 2px 6px;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.quick::-webkit-scrollbar {
		display: none;
	}
	.chip {
		flex-shrink: 0;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 40px;
		padding: 0 16px 0 12px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		white-space: nowrap;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		touch-action: manipulation;
		transition:
			scale var(--motion-press) var(--ease-out),
			background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.chip:active {
		scale: 0.95;
	}
	.chip:hover {
		background: var(--bg-sunken);
	}
	.chip:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.chip-icon {
		display: inline-flex;
	}
	.cancel {
		flex-shrink: 0;
		height: 44px;
		padding: 0 8px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
	}
	.cancel:focus-visible,
	.clear:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.sheet-place {
		display: flex;
		flex-direction: column;
		gap: 12px;
		color: var(--bg-ink);
	}
	.sheet-place-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.clear {
		flex-shrink: 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		cursor: pointer;
	}
	.results {
		display: flex;
		flex-direction: column;
		margin: 8px 0 0;
		padding: 8px;
		max-height: min(420px, 55dvh);
		overflow-y: auto;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		list-style: none;
		scrollbar-width: thin;
		scrollbar-color: var(--bg-clear) transparent;
	}
	.results::-webkit-scrollbar {
		width: 6px;
	}
	.results::-webkit-scrollbar-track,
	.results::-webkit-scrollbar-button {
		display: none;
	}
	.results::-webkit-scrollbar-thumb {
		border-radius: var(--bg-radius-pill);
		background: var(--bg-clear);
	}
	.result {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		width: 100%;
		padding: 12px 16px;
		border: 0;
		border-radius: var(--bg-radius-nested);
		corner-shape: var(--bg-corner);
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.result:hover,
	.result.selected {
		background: var(--bg-sunken);
	}
	.result:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.result-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.result-name {
		overflow: hidden;
		font-size: 15px;
		font-weight: 500;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.result-detail {
		overflow: hidden;
		color: var(--bg-ink-2);
		font-size: 13px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.result-distance {
		flex-shrink: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		font-variant-numeric: tabular-nums;
	}
	.note {
		padding: 16px;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.skeleton-row {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 14px 16px;
	}
	.skeleton-line {
		display: block;
		height: 12px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
	}
	.skeleton-line.w1 {
		width: 62%;
	}
	.skeleton-line.w2 {
		width: 40%;
	}

	@media (max-width: 720px) {
		.page {
			--safe-top: 0px;
			--safe-bottom: 0px;
		}
		.page:not(.embedded),
		.page.expanded {
			--safe-top: env(safe-area-inset-top);
			--safe-bottom: env(safe-area-inset-bottom);
		}
		.tilt {
			justify-content: center;
			width: 44px;
			padding: 0;
		}
		.tilt span {
			display: none;
		}
		.tilt :global(svg) {
			display: block;
		}
		.tilt[aria-pressed='true'] {
			background: var(--bg-primary);
			color: var(--bg-on-primary);
		}
		.bar {
			top: calc(var(--safe-top) + 16px);
		}
		.page.typing .bar {
			opacity: 0;
		}
		.page.typing .bar > :global(*) {
			pointer-events: none;
		}
		.search {
			position: absolute;
			top: auto;
			bottom: calc(12px + var(--safe-bottom));
			right: 12px;
			left: 12px;
			z-index: 3;
			display: flex;
			flex-direction: column;
			box-sizing: border-box;
			width: auto;
			padding: 0;
			border-radius: var(--bg-radius-card);
			corner-shape: var(--bg-corner);
			background-color: transparent;
			box-shadow: 0 0 0 transparent;
			transform: none;
			pointer-events: none;
			transition:
				padding 280ms var(--bg-card-ease),
				background-color 280ms var(--bg-card-ease),
				box-shadow 280ms var(--bg-card-ease);
		}
		.search > :global(*) {
			pointer-events: auto;
		}
		.search.sheeted {
			max-height: calc(100dvh - var(--keyboard-height) - 24px - var(--safe-top));
			bottom: calc(12px + var(--keyboard-height));
			pointer-events: none;
		}
		.field {
			height: 44px;
			padding: 0 14px;
			transition:
				background-color 280ms var(--bg-card-ease),
				box-shadow 280ms var(--bg-card-ease);
		}
		.query {
			order: 1;
		}
		.quick {
			order: 2;
			margin: 10px -12px 0;
			padding: 4px 12px 2px;
		}
		.chip {
			height: 44px;
			font-size: 15px;
		}
		.cancel {
			animation: cancel-in 240ms var(--ease-out) backwards;
		}
		@keyframes cancel-in {
			from {
				opacity: 0;
				translate: 12px 0;
			}
		}
		.results {
			flex: 1 1 auto;
			min-height: 0;
			max-height: none;
			order: 0;
			margin: 0 0 8px;
			padding: 12px 8px;
			border-radius: var(--bg-radius-card);
			corner-shape: var(--bg-corner);
			background: var(--bg-card);
			box-shadow: none;
		}
		.place-sheet {
			position: absolute;
			right: 0;
			bottom: 0;
			left: 0;
			z-index: 3;
			box-sizing: border-box;
			padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
			border-radius: var(--bg-radius-sheet) var(--bg-radius-sheet) 0 0;
			background: var(--bg-card);
			box-shadow: var(--bg-shadow-up);
			animation: place-up 300ms var(--ease-out) backwards;
		}
		@keyframes place-up {
			from {
				translate: 0 100%;
			}
		}
		.expand {
			display: none;
		}
		.page.embedded.expanded {
			position: fixed;
			inset: 0;
			z-index: 100;
			height: auto;
			border-radius: 0;
		}
		.clear {
			width: 36px;
			height: 36px;
		}
		.sheet-place .place-links a {
			background: var(--bg-sunken);
		}
		.page :global(.maplibregl-ctrl-bottom-left) {
			bottom: calc(var(--search-height) + var(--search-clearance, 126px) + var(--safe-bottom));
		}
		@media (prefers-reduced-motion: reduce) {
			.search,
			.field,
			.place-sheet,
			.cancel {
				transition: none;
				animation: none;
			}
		}
	}

	.place-card {
		position: absolute;
		bottom: 24px;
		left: 50%;
		z-index: 2;
		display: flex;
		flex-direction: column;
		gap: 12px;
		box-sizing: border-box;
		width: min(420px, calc(100% - 32px));
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		transform: translateX(-50%);
	}
	.place-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.place-text strong,
	.place-text span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.place-text strong {
		font-size: 15px;
		font-weight: 600;
	}
	.place-text span {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.place-links {
		display: flex;
		grid-template-columns: 1fr;
		gap: 8px;
	}
	.place-links a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		width: 100%;
		height: 44px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font-size: 14px;
		font-weight: 500;
		text-decoration: none;
	}
	.place-links img {
		flex-shrink: 0;
		border-radius: 22%;
		box-shadow:
			0 0 0 1px var(--bg-secondary-border),
			0 6px 16px rgba(0, 0, 0, 0.12);
		transition:
			rotate var(--bg-hover-time) var(--bg-hover-ease),
			scale var(--bg-hover-time) var(--bg-hover-ease);
	}
	.place-links a:hover img,
	.place-links a:focus-visible img {
		rotate: var(--tilt);
		scale: 1.05;
	}
	@media (prefers-reduced-motion: reduce) {
		.place-links img {
			transition: none;
		}
	}
	.place-links a:hover {
		background: var(--bg-clear);
	}
	.place-links a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	.page :global(.maplibregl-ctrl-attrib.maplibregl-compact) {
		margin: 0 0 8px 8px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: none;
		color: var(--bg-ink-3);
	}
	.page :global(.maplibregl-ctrl-attrib.maplibregl-compact a) {
		color: inherit;
		text-decoration: underline;
	}
	.page :global(.maplibregl-ctrl-attrib-button) {
		background-color: var(--bg-ink-3);
		background-image: none;
		-webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='12' cy='12' r='8.5'/%3E%3Cpath d='M12 11v5'/%3E%3Ccircle cx='12' cy='8' r='.6' fill='black'/%3E%3C/svg%3E")
			center / 20px no-repeat;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='12' cy='12' r='8.5'/%3E%3Cpath d='M12 11v5'/%3E%3Ccircle cx='12' cy='8' r='.6' fill='black'/%3E%3C/svg%3E")
			center / 20px no-repeat;
	}

	:global(.drive-time) {
		width: fit-content;
		padding: 4px 8px;
		border-radius: var(--bg-radius-pill);
		background: var(--route-color);
		box-shadow: var(--bg-shadow-raised);
		color: #fff;
		font-family: var(--bg-sans);
		font-size: 13px;
		font-weight: 600;
		line-height: 1.2;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		pointer-events: none;
	}
	:global(.drive-time::after) {
		content: '';
		position: absolute;
		top: 100%;
		left: 50%;
		border: 6px solid transparent;
		border-top-color: var(--route-color);
		border-bottom: 0;
		transform: translate(-50%, -1px);
	}

	:global(.house) {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		box-shadow: var(--bg-shadow-raised);
		pointer-events: none;
	}
	:global(.house svg) {
		fill: var(--bg-on-primary);
	}

	@media (min-width: 721px) {
		.page:not(.embedded) .search {
			--field-width: min(420px, calc(100% - 420px));
			right: 0;
			left: 0;
			width: auto;
			transform: none;
			pointer-events: none;
		}
		.page:not(.embedded) .search > :global(*) {
			pointer-events: auto;
		}
		.page:not(.embedded) :is(.query, .results) {
			width: var(--field-width);
			margin-inline: auto;
		}
		.page:not(.embedded) .quick {
			padding-inline: calc((100% - var(--field-width)) / 2) 16px;
			pointer-events: none;
		}
		.page:not(.embedded) .chip {
			pointer-events: auto;
		}
		.page.embedded .search-pill {
			position: absolute;
			left: 50%;
			display: inline-flex;
			translate: -50% 0;
		}
		.page.embedded .search {
			top: auto;
			right: 12px;
			bottom: 12px;
			left: 12px;
			width: auto;
			padding: 0;
			border-radius: var(--bg-radius-card);
			corner-shape: var(--bg-corner);
			background-color: transparent;
			box-shadow: 0 0 0 transparent;
			transform: none;
			pointer-events: none;
			transition:
				padding var(--motion-slow) var(--ease-out),
				background-color var(--motion-slow) var(--ease-out),
				box-shadow var(--motion-slow) var(--ease-out);
		}
		.page.embedded .sheet-body {
			display: flex;
			flex-direction: column;
			justify-content: flex-end;
			margin: 0 -12px;
			transition: height var(--motion-slow) var(--ease-out);
		}
		.page.embedded .sheet-track {
			display: flow-root;
			flex-shrink: 0;
			padding: 0 12px;
		}
		.page.embedded :is(.query, .quick, .results) {
			pointer-events: auto;
		}
		.page.embedded .search.open :is(.query, .results) {
			animation: sheet-content-in var(--motion-slow) var(--ease-out) backwards;
		}
		.page.embedded .search:not(.open) .query {
			display: none;
		}
		.page.embedded .search.open {
			padding: 12px;
			background-color: var(--bg-card);
			box-shadow: var(--bg-shadow-raised);
			pointer-events: auto;
		}
		.page.embedded .field {
			transition: background-color var(--motion-slow) var(--ease-out);
		}
		.page.embedded .place-card {
			animation: card-in var(--motion-slow) var(--ease-out) backwards;
		}
		.page.embedded .search.open .field,
		.page.embedded .search.open .chip {
			background: var(--bg-sunken);
		}
		.page.embedded .search.open .results {
			padding: 0;
		}
		.page.embedded .quick {
			gap: 6px;
			margin: 0 -12px;
			padding: 2px 12px;
		}
		.page.embedded .search.open .quick {
			margin-top: 8px;
		}
		.page.embedded .chip {
			flex: 1 0 auto;
			justify-content: center;
			gap: 6px;
			padding: 0 10px;
			font-size: 13px;
		}
		.page.embedded .chip-icon :global(svg) {
			width: 16px;
			height: 16px;
		}
		.page.embedded :global(.maplibregl-ctrl-bottom-left) {
			bottom: 56px;
		}
		@keyframes sheet-content-in {
			from {
				opacity: 0;
			}
		}
		@keyframes card-in {
			from {
				opacity: 0;
				translate: 0 var(--motion-slide);
			}
		}
		@media (prefers-reduced-motion: reduce) {
			.page.embedded :is(.search, .sheet-body, .field) {
				transition: none;
			}
			.page.embedded :is(.query, .quick, .results, .place-card) {
				animation: none;
			}
		}
	}
</style>
