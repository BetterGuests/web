<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import type { COETMap } from '@coet/map';
	import { fade, scale } from 'svelte/transition';
	import { cubicOut, cubicInOut } from 'svelte/easing';
	import { goto, refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { Button, ListingCard } from '#lib/brand/index.ts';
	import { toggleSavedStay } from '#lib/stays/saveToWishlist.svelte.ts';
	import { isSaved } from '#lib/stays/wishlists.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import StateScreen from '#lib/components/StateScreen.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import { createSearch } from '#lib/stays/search.svelte.ts';
	import type { PageData } from './$types';
	import { clusterLabel, clusterPoints } from '#lib/stays/cluster.ts';
	import type { Cluster, LatLon, Stay } from '#lib/stays/types.ts';
	import {
		MAP_MAX_ZOOM,
		MAP_MIN_ZOOM,
		MAP_TRACKPAD_ZOOM_RATE,
		MAP_WHEEL_ZOOM_RATE
	} from '#lib/stays/mapZoom.ts';
	import { appleMapPalette } from '#lib/stays/mapPalette.ts';
	import {
		DEFAULT_FILTERS,
		DEFAULT_MAX_NIGHTLY,
		FILTER_AMENITIES,
		STAY_TYPES,
		matchesFilters
	} from '#lib/stays/stayFilters.ts';
	import { formatUsd, nightlyPrice, nightlyWas, savingLabel } from '#lib/stays/stayPricing.ts';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	const stays = $derived(data.stays);

	const GLOBE_CAMERA = { lat: 20, lon: -95, zoom: MAP_MIN_ZOOM + 0.15, bearing: 0, pitch: 0 };
	const RECENTER_SECONDS = 1.2;
	const CITY_ZOOM = 10.5;
	const SPLIT_SEARCH_STEP = 0.1;
	const SPLIT_ZOOM_MARGIN = 0.3;
	const CLUSTER_ZOOM_MS = 900;
	const CLUSTER_FADE_MS = 220;
	const PREVIEW_ENTER_MS = 180;
	const PREVIEW_EXIT_MS = 120;
	const PREVIEW_START_SCALE = 0.94;
	const LOCATION_TIMEOUT_MS = 6000;
	const TRAY_WIDTH = 640;
	const TRAY_GUTTER = 16;
	const TRAY_MIN_VIEWPORT = 900;
	const TRAY_SLIDE_MS = 320;
	const SITE_BAR_HEIGHT = 81;
	const TRAY_DESKTOP_TOP = 96;
	const SKELETON_CARDS = [1, 2, 3, 4];
	const MAX_CARD_PHOTOS = 8;
	const PREVIEW_WIDTH = 300;
	const PREVIEW_ROOM_ABOVE = 360;
	const PREVIEW_GAP = 12;
	const PREVIEW_EDGE = 12;
	const PREVIEW_HIDE_DELAY_MS = 120;
	const PRICE_STEP = 50;
	const MAX_GUESTS = 12;
	const HISTOGRAM_BINS = DEFAULT_MAX_NIGHTLY / PRICE_STEP;

	const filters = $state({ ...DEFAULT_FILTERS });
	let pins: Record<string, HTMLElement> = {};
	const search = createSearch();
	const NARROW_QUERY = '(max-width: 899px)';
	const rawWhere = $derived((page.url.searchParams.get('where') ?? '').trim());
	const where = $derived(rawWhere.toLowerCase());
	let narrow = $state(false);
	const matchesWhere = (stay: { location: string }) =>
		!where || stay.location.toLowerCase().includes(where);
	const visible = $derived(
		stays.filter((stay) => matchesWhere(stay) && matchesFilters(stay, filters))
	);
	const activeFilterCount = $derived(
		[
			filters.guests !== DEFAULT_FILTERS.guests,
			filters.minNightly !== DEFAULT_FILTERS.minNightly ||
				filters.maxNightly !== DEFAULT_FILTERS.maxNightly,
			filters.type !== DEFAULT_FILTERS.type,
			filters.amenities.length > 0
		].filter(Boolean).length
	);
	const trayHeading = $derived(
		`${visible.length > 1 ? 'Over ' : ''}${visible.length} ${visible.length === 1 ? 'home' : 'homes'}${rawWhere ? ` in ${rawWhere}` : ''}`
	);
	const histogram = $derived.by(() => {
		const counts = Array.from({ length: HISTOGRAM_BINS }, () => 0);
		for (const stay of stays) {
			const bin = Math.min(HISTOGRAM_BINS - 1, Math.floor(nightlyPrice(stay) / PRICE_STEP));
			counts[bin] = (counts[bin] ?? 0) + 1;
		}
		const peak = Math.max(1, ...counts);
		return counts.map((count, index) => ({
			height: count ? Math.max(12, (count / peak) * 100) : 4,
			inRange:
				index * PRICE_STEP >= filters.minNightly && (index + 1) * PRICE_STEP <= filters.maxNightly
		}));
	});

	let dialogEl = $state<HTMLDialogElement>();

	function openFilters() {
		dialogEl?.showModal();
	}
	function closeFilters() {
		dialogEl?.close();
	}
	function onDialogClick(event: MouseEvent) {
		if (event.target === dialogEl) closeFilters();
	}
	function setMin(value: number) {
		filters.minNightly = Math.min(value, filters.maxNightly - PRICE_STEP);
	}
	function setMax(value: number) {
		filters.maxNightly = Math.max(value, filters.minNightly + PRICE_STEP);
	}

	const TRAY_STAGES = ['closed', 'half', 'full'] as const;
	type TrayStage = (typeof TRAY_STAGES)[number];
	const TRAY_FULL_TOP = SITE_BAR_HEIGHT + 8;
	const CHIPS_TOP_OFFSET = 12;
	const CHIPS_HEIGHT = 44;
	const CHIPS_GAP = 12;
	const TRAY_FULL_TOP_NARROW = SITE_BAR_HEIGHT + CHIPS_TOP_OFFSET + CHIPS_HEIGHT + CHIPS_GAP;
	const HALF_RATIO = 0.5;
	const SWIPE_THRESHOLD = 40;
	let trayStage = $state<TrayStage>('half');
	const trayOpen = $derived(trayStage !== 'closed');
	let viewportHeight = $state(800);
	let dragTop = $state<number | null>(null);
	let dragStartY = 0;
	let dragStartTop = 0;
	const stageTops = $derived({
		full: narrow ? TRAY_FULL_TOP_NARROW : TRAY_FULL_TOP,
		half: viewportHeight * HALF_RATIO,
		closed: viewportHeight
	});
	const trayTop = $derived(dragTop ?? stageTops[trayStage]);

	const DRAG_START_DISTANCE = 6;
	let pressed = false;
	let resultsEl = $state<HTMLElement>();

	function onTrayPointerDown(event: PointerEvent) {
		if (!narrow) return;
		pressed = true;
		dragStartY = event.clientY;
		dragStartTop = trayTop;
	}
	function onTrayPointerMove(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (!pressed) return;
		const delta = event.clientY - dragStartY;
		if (dragTop === null) {
			if (Math.abs(delta) < DRAG_START_DISTANCE) return;
			const inHeader = event.target instanceof Element && !!event.target.closest('.tray-head');
			const listAtTop = (resultsEl?.scrollTop ?? 0) <= 0;
			const canDrag = inHeader || (delta > 0 && listAtTop);
			if (!canDrag) return;
			dragTop = trayTop;
			event.currentTarget.setPointerCapture(event.pointerId);
		}
		dragTop = Math.min(viewportHeight, Math.max(stageTops.full, dragStartTop + delta));
	}
	function shiftStage(step: number) {
		const index = TRAY_STAGES.indexOf(trayStage);
		const next = TRAY_STAGES[Math.min(TRAY_STAGES.length - 1, Math.max(0, index + step))];
		if (next) setStage(next);
	}
	function onTrayPointerUp(event: PointerEvent) {
		pressed = false;
		if (dragTop === null) return;
		const delta = event.clientY - dragStartY;
		if (delta > SWIPE_THRESHOLD) shiftStage(-1);
		else if (delta < -SWIPE_THRESHOLD) shiftStage(1);
		dragTop = null;
	}
	function setStage(stage: TrayStage) {
		trayStage = stage;
		if (stage === 'closed') {
			selectedId = null;
			hoveredId = null;
		}
	}
	function openForQuery(query: string) {
		if (!query) return;
		setStage(window.innerWidth >= TRAY_MIN_VIEWPORT ? 'full' : 'half');
	}

	$effect(() => {
		const query = where;
		untrack(() => {
			openForQuery(query);
		});
	});

	$effect(() => {
		search.state.where = rawWhere;
	});

	$effect(() => {
		const media = matchMedia(NARROW_QUERY);
		narrow = media.matches;
		const update = (event: MediaQueryListEvent) => {
			narrow = event.matches;
		};
		media.addEventListener('change', update);
		return () => {
			media.removeEventListener('change', update);
		};
	});

	function onSearchSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (!(event.target instanceof HTMLFormElement)) return;
		const params = new SvelteURLSearchParams();
		for (const [key, value] of new FormData(event.target)) {
			if (typeof value === 'string' && value.trim()) params.set(key, value.trim());
		}
		search.closePanel();
		openForQuery(params.get('where') ?? '');
		const target = params.size ? resolve(`/map?${params.toString()}`) : resolve('/map');
		void goto(target);
	}

	interface Preview {
		id: string;
		left: number;
		top: number;
		below: boolean;
	}

	let selectedId = $state<string | null>(null);
	let hoveredId = $state<string | null>(null);
	let preview = $state<Preview | null>(null);
	let previewTimer = 0;
	const previewStay = $derived(preview ? stays.find((stay) => stay.id === preview?.id) : undefined);

	function showPreview(id: string, pin: HTMLElement) {
		clearTimeout(previewTimer);
		hoveredId = id;
		if (!matchMedia('(hover: hover)').matches) return;
		const rect = pin.getBoundingClientRect();
		const center = rect.left + rect.width / 2;
		const maxLeft = window.innerWidth - PREVIEW_WIDTH - PREVIEW_EDGE;
		const below = rect.top < PREVIEW_ROOM_ABOVE;
		preview = {
			id,
			left: Math.min(Math.max(center - PREVIEW_WIDTH / 2, PREVIEW_EDGE), maxLeft),
			top: below ? rect.bottom + PREVIEW_GAP : rect.top - PREVIEW_GAP,
			below
		};
	}

	function scheduleHidePreview() {
		clearTimeout(previewTimer);
		previewTimer = window.setTimeout(() => {
			preview = null;
			hoveredId = null;
		}, PREVIEW_HIDE_DELAY_MS);
	}

	function keepPreview() {
		clearTimeout(previewTimer);
	}

	interface ClusterEntry {
		key: string;
		marker: { remove: () => void };
		badge: HTMLButtonElement;
	}

	let mapEl = $state<HTMLElement>();
	let coetMap = $state<COETMap>();

	let clusteredIds = $state(new Set<string>());
	let clusterMarkers: ClusterEntry[] = [];
	let clusterFrame = 0;

	function clusterKey(ids: string[]) {
		return [...ids].sort().join('|');
	}

	function clearClusterMarkers() {
		for (const { marker } of clusterMarkers) marker.remove();
		clusterMarkers = [];
	}

	function splitZoom(map: COETMap, group: Cluster) {
		const current = map.map.getZoom();
		const members = new Set(group.ids);
		const points = visible
			.filter((stay) => members.has(stay.id))
			.map((stay) => ({
				id: stay.id,
				...stay.coords,
				...map.project(stay.coords.lat, stay.coords.lon)
			}));
		for (
			let extra = SPLIT_SEARCH_STEP;
			current + extra < MAP_MAX_ZOOM;
			extra += SPLIT_SEARCH_STEP
		) {
			const factor = 2 ** extra;
			const scaled = points.map((point) => ({
				...point,
				x: point.x * factor,
				y: point.y * factor
			}));
			if (clusterPoints(scaled).length > 1)
				return Math.min(current + extra + SPLIT_ZOOM_MARGIN, MAP_MAX_ZOOM);
		}
		return MAP_MAX_ZOOM;
	}

	function clusterBadge(map: COETMap, group: Cluster) {
		const badge = document.createElement('button');
		badge.type = 'button';
		badge.className = 'cluster entering';
		badge.textContent = clusterLabel(group.ids.length);
		badge.setAttribute('aria-label', `${group.ids.length} stays, zoom in`);
		badge.addEventListener('click', () => {
			map.cancelFlight();
			map.map.easeTo({
				center: [group.lon, group.lat],
				zoom: splitZoom(map, group),
				bearing: 0,
				pitch: 0,
				duration: CLUSTER_ZOOM_MS,
				easing: cubicInOut,
				essential: true
			});
		});
		requestAnimationFrame(() => {
			requestAnimationFrame(() => {
				badge.classList.remove('entering');
			});
		});
		return badge;
	}

	function retireCluster(entry: ClusterEntry) {
		entry.badge.classList.add('leaving');
		window.setTimeout(() => {
			entry.marker.remove();
		}, CLUSTER_FADE_MS);
	}

	function recluster() {
		const map = coetMap;
		if (!map) return;
		const points = visible.map((stay) => ({
			id: stay.id,
			...stay.coords,
			...map.project(stay.coords.lat, stay.coords.lon)
		}));
		const groups = clusterPoints(points).filter((group) => group.ids.length > 1);
		const nextKeys = new Set(groups.map((group) => clusterKey(group.ids)));
		for (const entry of clusterMarkers) {
			if (!nextKeys.has(entry.key)) retireCluster(entry);
		}
		clusterMarkers = clusterMarkers.filter((entry) => nextKeys.has(entry.key));
		for (const group of groups) {
			const key = clusterKey(group.ids);
			if (clusterMarkers.some((entry) => entry.key === key)) continue;
			const badge = clusterBadge(map, group);
			const marker = map.addMarker({
				lat: group.lat,
				lon: group.lon,
				element: markerHolder(badge),
				anchor: 'center'
			});
			clusterMarkers.push({ key, marker, badge });
		}
		const nextIds = new Set(groups.flatMap((group) => group.ids));
		const unchanged =
			nextIds.size === clusteredIds.size && [...nextIds].every((id) => clusteredIds.has(id));
		if (!unchanged) clusteredIds = nextIds;
	}

	function scheduleRecluster() {
		cancelAnimationFrame(clusterFrame);
		clusterFrame = requestAnimationFrame(recluster);
	}

	$effect(() => {
		const map = coetMap;
		if (!map) return;
		recluster();
		map.map.on('moveend', scheduleRecluster);
		map.map.on('zoomend', scheduleRecluster);
		return () => {
			map.map.off('moveend', scheduleRecluster);
			map.map.off('zoomend', scheduleRecluster);
		};
	});

	$effect(() => {
		const shown = new Set(visible.map((stay) => stay.id));
		const highlighted = new Set([hoveredId, selectedId]);
		if (!coetMap) return;
		for (const [id, pin] of Object.entries(pins)) {
			pin.classList.toggle('hidden', !shown.has(id) || clusteredIds.has(id));
			pin.classList.toggle('active', highlighted.has(id));
		}
	});

	$effect(() => {
		const map = coetMap;
		if (!map) return;
		const wide = window.innerWidth >= TRAY_MIN_VIEWPORT;
		const left = trayOpen && wide ? TRAY_WIDTH + TRAY_GUTTER * 2 : 0;
		map.map.easeTo({ padding: { left }, duration: TRAY_SLIDE_MS });
	});

	function clearFilters() {
		Object.assign(filters, DEFAULT_FILTERS, { amenities: [] });
	}
	function toggleAmenity(amenity: string) {
		filters.amenities = filters.amenities.includes(amenity)
			? filters.amenities.filter((item) => item !== amenity)
			: [...filters.amenities, amenity];
	}

	function closeTray() {
		setStage('closed');
	}

	function markerHolder(content: HTMLElement) {
		const holder = document.createElement('div');
		holder.className = 'marker-holder';
		holder.append(content);
		return holder;
	}

	function pinFor(stay: Stay) {
		const pin = document.createElement('button');
		pin.type = 'button';
		pin.className = 'pin';
		pin.textContent = stay.total === null ? stay.title : formatUsd(nightlyPrice(stay));
		pin.setAttribute('aria-label', `${stay.title}, ${stay.location}`);
		pin.addEventListener('click', () => {
			void goto(resolve('/stays/[id]', { id: stay.id }));
		});
		pin.addEventListener('pointerenter', () => {
			showPreview(stay.id, pin);
		});
		pin.addEventListener('pointerleave', scheduleHidePreview);
		return pin;
	}

	onMount(() => {
		let cancelled = false;
		const scheme = window.matchMedia('(prefers-color-scheme: dark)');
		const repaint = () => {
			coetMap?.setPalette(appleMapPalette());
		};
		scheme.addEventListener('change', repaint);
		void import('@coet/map').then((lib) => {
			if (cancelled || !mapEl) return;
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
			const instance = new lib.COETMap(mapEl, options);
			instance.map.scrollZoom.setWheelZoomRate(MAP_WHEEL_ZOOM_RATE);
			instance.map.scrollZoom.setZoomRate(MAP_TRACKPAD_ZOOM_RATE);
			for (const stay of stays) {
				const pin = pinFor(stay);
				pins[stay.id] = pin;
				instance.addMarker({ ...stay.coords, element: markerHolder(pin), anchor: 'center' });
			}
			instance.map.on('movestart', () => {
				preview = null;
			});
			coetMap = instance;
			instance.map.on('zoom', trackZoom);
		});
		return () => {
			cancelled = true;
			clearTimeout(previewTimer);
			cancelAnimationFrame(clusterFrame);
			clearClusterMarkers();
			scheme.removeEventListener('change', repaint);
			coetMap?.destroy();
		};
	});

	let userCity: LatLon | null = null;

	function currentPosition() {
		return new Promise<LatLon | null>((settle) => {
			if (!('geolocation' in navigator)) {
				settle(null);
				return;
			}
			navigator.geolocation.getCurrentPosition(
				({ coords }) => {
					settle({ lat: coords.latitude, lon: coords.longitude });
				},
				() => {
					settle(null);
				},
				{ timeout: LOCATION_TIMEOUT_MS, maximumAge: 600000 }
			);
		});
	}

	const TILT_PITCH = 60;
	const TILT_MS = 600;
	const THREE_D_MIN_ZOOM = 12;
	let tilted = $state(false);
	let closeEnoughFor3d = $state(false);
	let detailLoaded = false;

	function loadDetail() {
		if (detailLoaded) return;
		detailLoaded = true;
		if (!coetMap) return;
		coetMap.options.terrain = true;
		coetMap.options.buildings = true;
		coetMap.setPalette(coetMap.palette);
	}

	function trackZoom() {
		if (!coetMap) return;
		const close = coetMap.map.getZoom() >= THREE_D_MIN_ZOOM;
		if (close === closeEnoughFor3d) return;
		closeEnoughFor3d = close;
		if (close || !tilted) return;
		tilted = false;
		coetMap.map.easeTo({ pitch: 0, duration: TILT_MS });
	}

	function toggle3d() {
		if (!coetMap) return;
		const next = !tilted;
		tilted = next;
		if (next) loadDetail();
		coetMap.map.easeTo({ pitch: next ? TILT_PITCH : 0, duration: TILT_MS });
	}

	async function recenter() {
		userCity ??= await currentPosition();
		const camera = userCity ? { ...userCity, zoom: CITY_ZOOM, bearing: 0, pitch: 0 } : GLOBE_CAMERA;
		tilted = false;
		coetMap?.fly(camera, { duration: RECENTER_SECONDS, altitudeStyle: 'overviewFirst' });
	}
</script>

{#snippet stayCard(stay: Stay)}
	<ListingCard
		href="/stays/{stay.id}"
		title={stay.title}
		imageUrl={stay.photos[0]}
		images={stay.photos.slice(0, MAX_CARD_PHOTOS)}
		meta={stay.meta}
		rating={stay.rating}
		reviewCount={stay.reviewCount}
		price={stay.total === null ? undefined : formatUsd(nightlyPrice(stay))}
		was={stay.totalWas === null ? undefined : formatUsd(nightlyWas(stay))}
		saving={savingLabel(stay) || undefined}
		badge={stay.badge}
		favorite={isSaved(stay.id)}
		onfavoritetoggle={(celebrate: () => void) => {
			void toggleSavedStay(stay.id, { onsaved: celebrate, image: stay.photos[0] });
		}}
	/>
{/snippet}

<svelte:head>
	<title>Map · Better Guests</title>
</svelte:head>

<svelte:window bind:innerHeight={viewportHeight} />

<div
	class="page"
	class:tray-closed={!trayOpen}
	style:--tray-width="{TRAY_WIDTH}px"
	style:--tray-gutter="{TRAY_GUTTER}px"
	style:--tray-desktop-top="{TRAY_DESKTOP_TOP}px"
	style:--site-bar-height="{SITE_BAR_HEIGHT}px"
>
	<div bind:this={mapEl} class="map" role="application" aria-label="Map of stays"></div>
	{#if !coetMap}
		<div class="map-skeleton" aria-hidden="true"></div>
	{/if}

	<SiteBar {search} placement="fixed" back mobileQuery={NARROW_QUERY} onsearch={onSearchSubmit} />

	<div class="controls">
		<div class="bar-actions">
			<Button variant="secondary" size="sm" onclick={openFilters}>
				Filters{activeFilterCount ? ` · ${activeFilterCount}` : ''}
			</Button>
			{#if closeEnoughFor3d || tilted}
				<Button variant="secondary" size="sm" onclick={toggle3d} aria-pressed={tilted}>
					{tilted ? '2D' : '3D'}
				</Button>
			{/if}
			<Button variant="secondary" size="sm" onclick={recenter}>Recenter</Button>
		</div>
		{#if closeEnoughFor3d || tilted}
			<button
				type="button"
				class="round"
				aria-label={tilted ? 'Switch to 2D' : 'Switch to 3D'}
				aria-pressed={tilted}
				onclick={toggle3d}
			>
				<Icon name="cube" size={18} />
			</button>
		{/if}
		<button type="button" class="round" aria-label="Recenter map" onclick={recenter}>
			<Icon name="locate" size={18} />
		</button>
		<button
			type="button"
			class="round filter-icon"
			aria-label="Filters{activeFilterCount ? `, ${activeFilterCount} active` : ''}"
			onclick={openFilters}
		>
			<Icon name="sliders" size={18} />
			{#if activeFilterCount}
				<span class="filter-badge" aria-hidden="true">{activeFilterCount}</span>
			{/if}
		</button>
	</div>

	<aside
		class="tray"
		class:open={trayOpen}
		class:full={trayStage === 'full'}
		ondragstart={(event) => {
			event.preventDefault();
		}}
		class:dragging={dragTop !== null}
		onpointerdown={onTrayPointerDown}
		onpointermove={onTrayPointerMove}
		onpointerup={onTrayPointerUp}
		onpointercancel={onTrayPointerUp}
		style:--tray-top="{trayTop}px"
		aria-label="Stays"
		inert={!trayOpen}
	>
		<div class="tray-head">
			<span class="grab" aria-hidden="true"></span>
			<span class="serif tray-title" aria-live="polite"
				>{visible.length} {visible.length === 1 ? 'stay' : 'stays'}</span
			>
			<span class="tray-count" aria-live="polite">{trayHeading}</span>
			<div class="tray-actions">
				<button type="button" class="close" aria-label="Collapse list" onclick={closeTray}>
					<svg
						viewBox="0 0 24 24"
						width="18"
						height="18"
						fill="none"
						stroke="currentColor"
						stroke-width="1.8"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg
					>
				</button>
			</div>
		</div>
		<ul class="results" bind:this={resultsEl} aria-busy={!coetMap}>
			{#if !coetMap}
				{#each SKELETON_CARDS as n (n)}
					<li class="skeleton-card" aria-hidden="true">
						<span class="skeleton-photo"></span>
						<span class="skeleton-line w1"></span>
						<span class="skeleton-line w2"></span>
						<span class="skeleton-line w3"></span>
						<span class="skeleton-line w4"></span>
					</li>
				{/each}
			{/if}
			{#each coetMap ? visible : [] as stay (stay.id)}
				<li
					id="stay-{stay.id}"
					class:selected={stay.id === selectedId}
					onpointerenter={() => (hoveredId = stay.id)}
					onpointerleave={() => (hoveredId = null)}
					onfocusin={() => (hoveredId = stay.id)}
					onfocusout={() => (hoveredId = null)}
				>
					{@render stayCard(stay)}
				</li>
			{/each}
			{#if coetMap && visible.length === 0}
				<li class="empty">
					<StateScreen
						fill={false}
						title="No stays here yet"
						message="Try a different place or loosen your filters."
						actionLabel={activeFilterCount > 0 ? 'Clear filters' : undefined}
						onaction={clearFilters}
					/>
				</li>
			{/if}
		</ul>
	</aside>

	{#if preview && previewStay}
		<div
			class="preview"
			class:below={preview.below}
			style:left="{preview.left}px"
			style:top="{preview.top}px"
			style:width="{PREVIEW_WIDTH}px"
			in:scale={{ start: PREVIEW_START_SCALE, duration: PREVIEW_ENTER_MS, easing: cubicOut }}
			out:fade={{ duration: PREVIEW_EXIT_MS }}
			onpointerenter={keepPreview}
			onpointerleave={scheduleHidePreview}
		>
			{@render stayCard(previewStay)}
		</div>
	{/if}

	{#if stays.length === 0}
		<div class="no-stays">
			{#if data.failed}
				<StateScreen
					role="alert"
					title="We couldn’t load stays"
					message="Something went wrong on our side, not yours. Give it a moment and try again."
					actionLabel="Try again"
					onaction={() => {
						void refreshAll();
					}}
				/>
			{:else}
				<StateScreen
					title="No stays yet"
					message="There are no listings to show right now. Check back soon, or list your own place."
					actionLabel="Check again"
					onaction={() => {
						void refreshAll();
					}}
					href="/host"
					hrefLabel="List your place"
				/>
			{/if}
		</div>
	{/if}

	<button
		type="button"
		class="tray-handle"
		class:visible={!trayOpen}
		inert={trayOpen}
		aria-label="Show {visible.length} {visible.length === 1 ? 'stay' : 'stays'}"
		onclick={() => {
			setStage('half');
		}}
	>
		<span class="serif tray-handle-title"
			>{visible.length} {visible.length === 1 ? 'stay' : 'stays'}</span
		>
		<svg
			viewBox="0 0 24 24"
			width="18"
			height="18"
			fill="none"
			stroke="currentColor"
			stroke-width="1.8"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg
		>
	</button>

	<dialog
		bind:this={dialogEl}
		class="filter-dialog"
		aria-labelledby="filters-title"
		onclick={onDialogClick}
	>
		<header class="dialog-head">
			<span class="grabber" aria-hidden="true"></span>
			<h2 id="filters-title" class="dialog-title">Filters</h2>
			<button type="button" class="close" aria-label="Close filters" onclick={closeFilters}>
				<Icon name="close" size={18} />
			</button>
		</header>

		<div class="dialog-body">
			<section class="group" aria-labelledby="recommended-title">
				<h3 id="recommended-title" class="group-title">Stay options</h3>
				<div class="tiles">
					{#each FILTER_AMENITIES as option (option.key)}
						<button
							type="button"
							class="tile"
							aria-pressed={filters.amenities.includes(option.key)}
							onclick={() => {
								toggleAmenity(option.key);
							}}
						>
							<span class="tile-art">
								{#if option.image}
									<img src={option.image} alt="" width="72" height="72" />
								{/if}
							</span>
							<span class="tile-label">{option.label}</span>
						</button>
					{/each}
				</div>
			</section>

			<section class="group" aria-labelledby="type-title">
				<h3 id="type-title" class="group-title">Type of place</h3>
				<div class="segmented" role="group" aria-label="Type of place">
					{#each STAY_TYPES as option (option)}
						<button
							type="button"
							aria-pressed={filters.type === option}
							onclick={() => (filters.type = option)}
						>
							{option === 'Unique stay' ? 'Unique' : option}
						</button>
					{/each}
				</div>
			</section>

			<section class="group" aria-labelledby="price-title">
				<h3 id="price-title" class="group-title">Price per night</h3>
				<div class="chart" aria-hidden="true">
					{#each histogram as bar, index (index)}
						<span class="hist-bar" class:in-range={bar.inRange} style:height="{bar.height}%"></span>
					{/each}
				</div>
				<div class="range">
					<span class="range-track"></span>
					<span
						class="range-fill"
						style:left="{(filters.minNightly / DEFAULT_MAX_NIGHTLY) * 100}%"
						style:right="{100 - (filters.maxNightly / DEFAULT_MAX_NIGHTLY) * 100}%"
					></span>
					<input
						type="range"
						aria-label="Minimum nightly price"
						min="0"
						max={DEFAULT_MAX_NIGHTLY}
						step={PRICE_STEP}
						value={filters.minNightly}
						oninput={(event) => {
							setMin(event.currentTarget.valueAsNumber);
						}}
					/>
					<input
						type="range"
						aria-label="Maximum nightly price"
						min="0"
						max={DEFAULT_MAX_NIGHTLY}
						step={PRICE_STEP}
						value={filters.maxNightly}
						oninput={(event) => {
							setMax(event.currentTarget.valueAsNumber);
						}}
					/>
				</div>
				<div class="price-boxes">
					<label class="price-box">
						<span class="price-box-label">Minimum</span>
						<span class="price-field">
							<span aria-hidden="true">$</span>
							<input
								type="number"
								inputmode="numeric"
								min="0"
								max={DEFAULT_MAX_NIGHTLY}
								step={PRICE_STEP}
								value={filters.minNightly}
								onchange={(event) => {
									setMin(event.currentTarget.valueAsNumber || 0);
								}}
							/>
						</span>
					</label>
					<label class="price-box end">
						<span class="price-box-label">Maximum</span>
						<span class="price-field">
							<span aria-hidden="true">$</span>
							<input
								type="number"
								inputmode="numeric"
								min="0"
								max={DEFAULT_MAX_NIGHTLY}
								step={PRICE_STEP}
								value={filters.maxNightly}
								onchange={(event) => {
									setMax(event.currentTarget.valueAsNumber || DEFAULT_MAX_NIGHTLY);
								}}
							/>
						</span>
					</label>
				</div>
			</section>

			<section class="group" aria-labelledby="guests-title">
				<h3 id="guests-title" class="group-title">Guests</h3>
				<div class="stepper">
					<span class="stepper-label"><Icon name="guests" size={20} /> At least</span>
					<div class="stepper-controls">
						<button
							type="button"
							aria-label="Fewer guests"
							disabled={filters.guests <= 1}
							onclick={() => (filters.guests -= 1)}>−</button
						>
						<span class="stepper-value" aria-live="polite">{filters.guests}</span>
						<button
							type="button"
							aria-label="More guests"
							disabled={filters.guests >= MAX_GUESTS}
							onclick={() => (filters.guests += 1)}>+</button
						>
					</div>
				</div>
			</section>
		</div>

		<footer class="dialog-foot">
			<button type="button" class="clear-all" onclick={clearFilters}>Clear all</button>
			<button type="button" class="leather show-stays" onclick={closeFilters}>
				Show {visible.length}
				{visible.length === 1 ? 'stay' : 'stays'}
			</button>
		</footer>
	</dialog>
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.page {
		position: relative;
		height: 100dvh;
		overflow: hidden;
	}
	.map {
		position: absolute;
		inset: 0;
	}
	.no-stays {
		position: absolute;
		inset: 0;
		z-index: 3;
		display: grid;
		place-items: center;
		overflow-y: auto;
		background: var(--bg-ground);
	}
	.map-skeleton {
		position: absolute;
		inset: 0;
		background: var(--bg-sunken);
	}
	.skeleton-card {
		display: flex;
		flex-direction: column;
		gap: 10px;
		pointer-events: none;
	}
	.skeleton-photo {
		display: block;
		aspect-ratio: 1;
		border-radius: var(--bg-radius-photo);
		background: var(--bg-sunken);
	}
	.skeleton-line {
		display: block;
		height: 12px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
	}
	.skeleton-line.w1 {
		width: 72%;
		margin-top: 8px;
	}
	.skeleton-line.w2 {
		width: 56%;
	}
	.skeleton-line.w3 {
		width: 64%;
	}
	.skeleton-line.w4 {
		width: 80%;
	}
	.controls {
		position: absolute;
		top: calc(var(--site-bar-height) + 12px);
		right: 16px;
		left: 16px;
		z-index: 4;
		display: flex;
		justify-content: flex-end;
		pointer-events: none;
	}
	.controls > :global(*) {
		pointer-events: auto;
	}
	.bar-actions {
		display: flex;
		gap: 8px;
	}
	.round {
		display: none;
	}

	.tray {
		position: fixed;
		top: var(--tray-top, 50dvh);
		bottom: 0;
		left: var(--tray-gutter);
		z-index: 3;
		display: flex;
		flex-direction: column;
		width: min(var(--tray-width), calc(100% - 2 * var(--tray-gutter)));
		border-radius: var(--bg-radius-card) var(--bg-radius-card) 0 0;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		transform: translateY(100%);
		visibility: hidden;
		transition:
			transform 320ms var(--bg-card-ease),
			top 320ms var(--bg-card-ease),
			visibility 0s linear 320ms;
	}
	.tray.open {
		transform: none;
		visibility: visible;
		transition:
			transform 320ms var(--bg-card-ease),
			top 320ms var(--bg-card-ease),
			left 320ms var(--bg-card-ease),
			width 320ms var(--bg-card-ease);
	}
	.tray.open.full {
		left: 0;
		width: 100%;
	}
	.tray.open:not(.full) {
		padding-bottom: 24px;
	}
	.tray:not(.full) {
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}
	.tray :global(img),
	.tray :global(a) {
		-webkit-user-drag: none;
	}
	.page :global(.maplibregl-ctrl-attrib.maplibregl-compact) {
		margin: 0 8px 8px 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: none;
	}
	.page :global(.maplibregl-ctrl-attrib-button) {
		background-color: var(--bg-ink-3);
		background-image: none;
		-webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='12' cy='12' r='8.5'/%3E%3Cpath d='M12 11v5'/%3E%3Ccircle cx='12' cy='8' r='.6' fill='black'/%3E%3C/svg%3E")
			center / 20px no-repeat;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='12' cy='12' r='8.5'/%3E%3Cpath d='M12 11v5'/%3E%3Ccircle cx='12' cy='8' r='.6' fill='black'/%3E%3C/svg%3E")
			center / 20px no-repeat;
	}
	@media (max-width: 899px) {
		.page .tray,
		.page .tray-handle {
			left: 0;
			width: 100%;
		}
		.page.tray-closed :global(.maplibregl-ctrl-bottom-right) {
			bottom: calc(52px + 4px);
		}
		.page.tray-closed :global(.maplibregl-ctrl-attrib.maplibregl-compact) {
			margin-bottom: 0;
		}
	}
	.tray:not(.full) .results {
		overflow-y: auto;
		touch-action: pan-y;
		overscroll-behavior: contain;
	}
	.tray.dragging {
		transition: none;
	}
	.tray-handle {
		position: fixed;
		bottom: 0;
		left: var(--tray-gutter);
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		width: min(var(--tray-width), calc(100% - 2 * var(--tray-gutter)));
		height: 52px;
		padding: 0 20px;
		border: 0;
		border-radius: var(--bg-radius-card) var(--bg-radius-card) 0 0;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-ink);
		cursor: pointer;
		transform: translateY(100%);
		visibility: hidden;
		transition:
			transform 320ms var(--bg-card-ease),
			visibility 0s linear 320ms;
	}
	.tray-handle.visible {
		transform: none;
		visibility: visible;
		transition: transform 320ms var(--bg-card-ease) 120ms;
	}
	.tray-handle-title {
		font-size: 22px;
		font-weight: 400;
		line-height: 1;
	}
	.tray-handle:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.tray-head {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 22px 20px 12px;
		cursor: grab;
		touch-action: none;
	}
	.tray.dragging .tray-head {
		cursor: grabbing;
	}
	.grab {
		position: absolute;
		top: 8px;
		left: 50%;
		width: 40px;
		height: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-clear);
		transform: translateX(-50%);
	}
	.tray-count {
		position: absolute;
		top: 50%;
		left: 50%;
		margin-top: 5px;
		max-width: calc(100% - 128px);
		overflow: hidden;
		color: var(--bg-ink);
		font-size: 16px;
		font-weight: 600;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
		transform: translate(-50%, -50%);
	}
	.tray-title {
		font-size: 28px;
		font-weight: 400;
		line-height: 1;
	}
	.tray-title {
		display: none;
	}
	.tray-actions {
		margin-left: auto;
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.close {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.close:hover {
		background: var(--bg-clear);
	}
	.close:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.results {
		display: grid;
		grid-template-columns: 1fr;
		align-content: start;
		gap: 20px;
		margin: 0;
		padding: 8px 16px calc(64px + env(safe-area-inset-bottom));
		overflow-y: auto;
		list-style: none;
		scrollbar-width: thin;
		scrollbar-color: var(--bg-clear) transparent;
	}
	.results::-webkit-scrollbar {
		width: 6px;
	}
	.results::-webkit-scrollbar-track,
	.results::-webkit-scrollbar-corner,
	.results::-webkit-scrollbar-button {
		display: none;
		background: transparent;
	}
	.results::-webkit-scrollbar-thumb {
		border-radius: var(--bg-radius-pill);
		background: var(--bg-clear);
	}
	.results::-webkit-scrollbar-thumb:hover {
		background: var(--bg-clear-hover);
	}
	@media (min-width: 900px) {
		.results {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.tray {
			top: var(--tray-desktop-top);
		}
		.tray.open.full {
			left: var(--tray-gutter);
			width: min(var(--tray-width), calc(100% - 2 * var(--tray-gutter)));
		}
		.tray.open:not(.full) {
			padding-bottom: 0;
		}
		.tray:not(.full) {
			touch-action: auto;
			user-select: auto;
			-webkit-user-select: auto;
		}
		.tray:not(.full) .results {
			overflow-y: auto;
			touch-action: auto;
		}
		.tray-head {
			cursor: default;
			touch-action: auto;
		}
		.grab,
		.tray-count {
			display: none;
		}
		.tray-title {
			display: block;
		}
	}
	@media (max-width: 899px) {
		.page.tray-closed :global(.maplibregl-ctrl-bottom-right) {
			bottom: calc(52px + 4px);
		}
		.page.tray-closed :global(.maplibregl-ctrl-attrib.maplibregl-compact) {
			margin-bottom: 0;
		}
	}
	.tray:not(.full) .results {
		overflow-y: auto;
		touch-action: pan-y;
		overscroll-behavior: contain;
	}
	.tray.dragging {
		transition: none;
	}
	.tray-handle {
		position: fixed;
		bottom: 0;
		left: var(--tray-gutter);
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		width: min(var(--tray-width), calc(100% - 2 * var(--tray-gutter)));
		height: 52px;
		padding: 0 20px;
		border: 0;
		border-radius: var(--bg-radius-card) var(--bg-radius-card) 0 0;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-ink);
		cursor: pointer;
		transform: translateY(100%);
		visibility: hidden;
		transition:
			transform 320ms var(--bg-card-ease),
			visibility 0s linear 320ms;
	}
	.tray-handle.visible {
		transform: none;
		visibility: visible;
		transition: transform 320ms var(--bg-card-ease) 120ms;
	}
	.tray-handle-title {
		font-size: 22px;
		font-weight: 400;
		line-height: 1;
	}
	.tray-handle:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.tray-head {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 22px 20px 12px;
		cursor: grab;
		touch-action: none;
	}
	.tray.dragging .tray-head {
		cursor: grabbing;
	}
	.grab {
		position: absolute;
		top: 8px;
		left: 50%;
		width: 40px;
		height: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-clear);
		transform: translateX(-50%);
	}
	.tray-count {
		position: absolute;
		top: 50%;
		left: 50%;
		margin-top: 5px;
		max-width: calc(100% - 128px);
		overflow: hidden;
		color: var(--bg-ink);
		font-size: 16px;
		font-weight: 600;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
		transform: translate(-50%, -50%);
	}
	.tray-title {
		font-size: 28px;
		font-weight: 400;
		line-height: 1;
	}
	.tray-title {
		display: none;
	}
	.tray-actions {
		margin-left: auto;
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.close {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.close:hover {
		background: var(--bg-clear);
	}
	.close:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.results {
		display: grid;
		grid-template-columns: 1fr;
		align-content: start;
		gap: 20px;
		margin: 0;
		padding: 8px 16px calc(64px + env(safe-area-inset-bottom));
		overflow-y: auto;
		list-style: none;
		scrollbar-width: thin;
		scrollbar-color: var(--bg-clear) transparent;
	}
	.results::-webkit-scrollbar {
		width: 6px;
	}
	.results::-webkit-scrollbar-track,
	.results::-webkit-scrollbar-corner,
	.results::-webkit-scrollbar-button {
		display: none;
		background: transparent;
	}
	.results::-webkit-scrollbar-thumb {
		border-radius: var(--bg-radius-pill);
		background: var(--bg-clear);
	}
	.results::-webkit-scrollbar-thumb:hover {
		background: var(--bg-clear-hover);
	}
	@media (min-width: 900px) {
		.results {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.tray {
			top: var(--tray-desktop-top);
		}
		.tray.open.full {
			left: var(--tray-gutter);
			width: min(var(--tray-width), calc(100% - 2 * var(--tray-gutter)));
		}
		.tray.open:not(.full) {
			padding-bottom: 0;
		}
		.tray:not(.full) {
			touch-action: auto;
			user-select: auto;
			-webkit-user-select: auto;
		}
		.tray:not(.full) .results {
			overflow-y: auto;
			touch-action: auto;
		}
		.tray-head {
			cursor: default;
			touch-action: auto;
		}
		.grab,
		.tray-count {
			display: none;
		}
		.tray-title {
			display: block;
		}
	}
	@media (max-width: 899px) {
		.controls {
			top: var(--site-bar-height);
			right: 0;
			left: 0;
			align-items: center;
			justify-content: flex-end;
			gap: 8px;
			padding: 12px 12px 4px;
		}
		.bar-actions {
			display: none;
		}
		.round {
			position: relative;
			display: flex;
			flex: 0 0 auto;
			align-items: center;
			justify-content: center;
			width: 36px;
			height: 36px;
			aspect-ratio: 1;
			padding: 0;
			border: 0;
			border-radius: var(--bg-radius-pill);
			background: var(--bg-card);
			box-shadow: var(--bg-shadow-raised);
			color: var(--bg-ink);
			cursor: pointer;
		}
		.filter-badge {
			position: absolute;
			top: -2px;
			right: -2px;
			min-width: 18px;
			height: 18px;
			padding: 0 5px;
			box-sizing: border-box;
			border-radius: var(--bg-radius-pill);
			background: var(--bg-primary);
			color: var(--bg-on-primary);
			font-size: 11px;
			font-weight: 600;
			line-height: 18px;
			text-align: center;
		}
		.round[aria-pressed='true'] {
			background: var(--bg-primary);
			color: var(--bg-on-primary);
		}
		.round:focus-visible {
			outline: 2px solid var(--bg-focus);
			outline-offset: 2px;
		}
	}
	.results li {
		min-width: 0;
	}
	.results li.selected :global(.bg-listing-card) {
		box-shadow: var(--bg-shadow-floating);
	}
	.empty {
		grid-column: 1 / -1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		padding: 40px 16px;
		text-align: center;
		color: var(--bg-ink-2);
		font-size: 14px;
	}

	.filter-dialog {
		width: min(780px, calc(100% - 32px));
		max-width: none;
		max-height: min(780px, calc(100dvh - 64px));
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-ink);
		overflow: hidden;
	}
	.filter-dialog[open] {
		display: flex;
		flex-direction: column;
	}
	.filter-dialog::backdrop {
		background: rgba(31, 27, 22, 0.5);
	}
	.dialog-head {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 72px;
		padding: 0 32px;
		border-bottom: 1px solid var(--bg-hairline);
		flex-shrink: 0;
	}
	.dialog-head .close {
		position: absolute;
		top: 18px;
		right: 20px;
		width: 36px;
		height: 36px;
	}
	.dialog-title {
		margin: 0;
		font-family: var(--bg-serif);
		font-size: 24px;
		font-weight: 400;
		letter-spacing: -0.03em;
		line-height: 1;
	}
	.grabber {
		display: none;
	}
	.dialog-body {
		flex: 1;
		padding: 0 32px;
		overflow-x: hidden;
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: var(--bg-clear) transparent;
	}
	.dialog-body::-webkit-scrollbar {
		width: 4px;
	}
	.dialog-body::-webkit-scrollbar-track,
	.dialog-body::-webkit-scrollbar-button {
		display: none;
	}
	.dialog-body::-webkit-scrollbar-thumb {
		border-radius: var(--bg-radius-pill);
		background: var(--bg-clear);
	}
	.group {
		padding: 28px 0;
		box-shadow: 0 -1px 0 var(--bg-hairline);
	}
	.group:first-child {
		box-shadow: none;
	}
	.group-title {
		margin: 0 0 20px;
		font-family: var(--bg-serif);
		font-size: 26px;
		font-weight: 400;
		letter-spacing: -0.02em;
	}
	.tiles {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 12px;
	}
	.tile {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		cursor: pointer;
	}
	.tile-art {
		display: grid;
		place-items: center;
		width: 100%;
		aspect-ratio: 1 / 0.95;
		border-radius: var(--bg-radius-input);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
		transition:
			box-shadow var(--bg-hover-time) var(--bg-hover-ease),
			background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.tile-art img {
		width: 72px;
		height: 72px;
		object-fit: contain;
	}
	.tile:hover .tile-art {
		background: var(--bg-sunken);
	}
	.tile[aria-pressed='true'] .tile-art {
		background: var(--bg-sunken);
		box-shadow: inset 0 0 0 2px var(--bg-primary);
	}
	.tile:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
		border-radius: var(--bg-radius-input);
	}
	.tile-label {
		font-size: 14px;
		font-weight: 500;
		text-align: center;
	}
	.segmented {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 4px;
		padding: 4px;
		border-radius: var(--bg-radius-pill);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
	}
	.segmented button {
		height: 48px;
		padding: 0 8px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.segmented button:hover {
		background: var(--bg-sunken);
	}
	.segmented button[aria-pressed='true'] {
		background: var(--bg-primary);
		color: var(--bg-on-primary);
	}
	.chart {
		display: flex;
		align-items: flex-end;
		gap: 3px;
		height: 72px;
		padding: 0 14px;
	}
	.hist-bar {
		flex: 1;
		border-radius: 3px 3px 0 0;
		background: var(--bg-clear);
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.hist-bar.in-range {
		background: var(--bg-accent);
	}
	.range {
		position: relative;
		height: 28px;
		margin: -13px 0 24px;
	}
	.range-track,
	.range-fill {
		position: absolute;
		top: 13px;
		height: 2px;
		border-radius: var(--bg-radius-pill);
	}
	.range-track {
		left: 0;
		right: 0;
		background: var(--bg-clear);
	}
	.range-fill {
		background: var(--bg-accent);
	}
	.range input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 28px;
		margin: 0;
		background: transparent;
		pointer-events: none;
		-webkit-appearance: none;
		appearance: none;
	}
	.range input::-webkit-slider-runnable-track {
		background: transparent;
	}
	.range input::-moz-range-track {
		background: transparent;
	}
	.range input::-webkit-slider-thumb {
		width: 28px;
		height: 28px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow:
			0 0 0 1px var(--bg-secondary-border-hover),
			var(--bg-shadow-raised);
		pointer-events: auto;
		cursor: grab;
		-webkit-appearance: none;
		appearance: none;
	}
	.range input::-moz-range-thumb {
		width: 28px;
		height: 28px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow:
			0 0 0 1px var(--bg-secondary-border-hover),
			var(--bg-shadow-raised);
		pointer-events: auto;
		cursor: grab;
	}
	.range input:focus-visible::-webkit-slider-thumb {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.range input:focus-visible::-moz-range-thumb {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.price-boxes {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16px;
	}
	.price-box {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.price-box.end {
		align-items: flex-end;
	}
	.price-box-label {
		color: var(--bg-ink-2);
		font-size: 15px;
		font-weight: 500;
	}
	.price-field {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		width: 168px;
		height: 56px;
		padding: 0 20px;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
		font-size: 16px;
		font-variant-numeric: tabular-nums;
	}
	.price-field input {
		width: 100%;
		text-align: left;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		-moz-appearance: textfield;
		appearance: textfield;
	}
	.price-field input::-webkit-inner-spin-button,
	.price-field input::-webkit-outer-spin-button {
		display: none;
	}
	.price-field:focus-within {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.price-field input:focus {
		outline: none;
	}
	.stepper {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.stepper-label {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 16px;
	}
	.stepper-controls {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.stepper-controls button {
		width: 36px;
		height: 36px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border-hover);
		color: var(--bg-ink);
		font: inherit;
		font-size: 20px;
		line-height: 1;
		cursor: pointer;
	}
	.stepper-controls button:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}
	.stepper-value {
		min-width: 24px;
		font-size: 16px;
		font-weight: 500;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	.dialog-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-shrink: 0;
		padding: 16px 32px;
		box-shadow: 0 -1px 0 var(--bg-hairline);
	}
	.leather.show-stays {
		height: 56px;
		padding: 0 28px;
	}
	.clear-all {
		height: 56px;
		padding: 0 24px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		font-weight: 500;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.clear-all:hover {
		background: var(--bg-sunken);
	}
	.segmented button:focus-visible,
	.stepper-controls button:focus-visible,
	.clear-all:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (max-width: 700px) {
		.filter-dialog {
			width: 100%;
			max-height: 92dvh;
			margin: auto 0 0;
			border-radius: var(--bg-radius-sheet) var(--bg-radius-sheet) 0 0;
		}
		.filter-dialog[open] {
			animation: sheet-up 320ms var(--bg-card-ease);
		}
		.grabber {
			position: absolute;
			top: 8px;
			left: 50%;
			display: block;
			width: 40px;
			height: 4px;
			border-radius: var(--bg-radius-pill);
			background: var(--bg-clear);
			transform: translateX(-50%);
		}
		.dialog-body {
			padding: 0 20px;
		}
		.tiles {
			display: flex;
			margin: 0 -20px;
			padding: 2px 20px 4px;
			overflow-x: auto;
			scroll-snap-type: x proximity;
			scroll-padding: 0 20px;
			scrollbar-width: none;
		}
		.tiles::-webkit-scrollbar {
			display: none;
		}
		.tile {
			flex: 0 0 140px;
			scroll-snap-align: start;
		}
		.dialog-foot {
			padding: 12px 20px calc(12px + env(safe-area-inset-bottom));
		}
		.segmented button {
			font-size: 13px;
		}
	}
	@keyframes sheet-up {
		from {
			transform: translateY(100%);
		}
		to {
			transform: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.filter-dialog[open] {
			animation: none;
		}
	}

	.preview {
		position: fixed;
		z-index: 30;
	}
	.preview {
		transform-origin: 50% 100%;
	}
	.preview.below {
		transform-origin: 50% 0;
	}
	.preview:not(.below) {
		transform: translateY(-100%);
	}
	:global(.marker-holder),
	:global(.marker-holder *) {
		cursor: pointer !important;
	}
	:global(.marker-holder) {
		display: flex;
	}
	:global(.pin) {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding: 0 14px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		color: var(--bg-on-primary);
		box-shadow: var(--bg-shadow-raised);
		font-family: var(--bg-sans);
		font-size: 14px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
		transition:
			scale var(--bg-hover-time) var(--bg-hover-ease),
			visibility 0s,
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	:global(.pin.hidden) {
		visibility: hidden;
		scale: 0.6;
		pointer-events: none;
		transition:
			scale 220ms var(--bg-hover-ease),
			visibility 0s 220ms;
	}
	:global(.pin:hover),
	:global(.pin.active) {
		z-index: 3;
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow:
			0 0 0 2px var(--bg-primary),
			var(--bg-shadow-raised);
		scale: 1.05;
	}
	:global(.cluster) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 44px;
		height: 44px;
		padding: 0 12px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		color: var(--bg-on-primary);
		box-shadow:
			0 0 0 4px color-mix(in srgb, var(--bg-primary) 25%, transparent),
			var(--bg-shadow-raised);
		font-family: var(--bg-sans);
		font-size: 15px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
		transition:
			scale 220ms var(--bg-hover-ease),
			visibility 0s;
	}
	:global(.cluster.entering),
	:global(.cluster.leaving) {
		visibility: hidden;
		scale: 0.6;
		pointer-events: none;
		transition:
			scale 220ms var(--bg-hover-ease),
			visibility 0s 220ms;
	}
	:global(.cluster.entering) {
		transition: none;
	}
	:global(.cluster:hover) {
		scale: 1.05;
	}
	@media (prefers-reduced-motion: reduce) {
		:global(.pin),
		:global(.cluster) {
			transition: none;
		}
	}
	:global(.cluster:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	:global(.pin:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
</style>
