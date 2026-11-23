<script>
	import { onMount, tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { Button, ListingCard } from '#lib/brand/index.js';
	import { isSignedIn } from '#lib/api.js';
	import { requestSignIn } from '#lib/authOverlay.svelte.js';
	import Icon from '#lib/Icon.svelte';
	import Stamp from '#lib/Stamp.svelte';
	import SearchBar from '#lib/SearchBar.svelte';
	import SearchSheet from '#lib/SearchSheet.svelte';
	import { createSearch } from '#lib/search.svelte.js';
	import { clusterLabel, clusterPoints } from '#lib/cluster.js';
	import {
		MAP_MAX_ZOOM,
		MAP_MIN_ZOOM,
		MAP_TRACKPAD_ZOOM_RATE,
		MAP_WHEEL_ZOOM_RATE,
		appleMapPalette
	} from '#lib/map.js';
	import {
		DEFAULT_FILTERS,
		DEFAULT_MAX_NIGHTLY,
		FILTER_AMENITIES,
		STAY_TYPES,
		formatUsd,
		matchesFilters,
		nightlyPrice,
		nightlyWas,
		savingLabel
	} from '#lib/stays.js';

	let { data } = $props();
	const stays = $derived(data.stays);

	const GLOBE_CAMERA = { lat: 20, lon: -95, zoom: MAP_MIN_ZOOM + 0.15, bearing: 0, pitch: 0 };
	const RECENTER_SECONDS = 1.2;
	const CITY_ZOOM = 10.5;
	const CLUSTER_ZOOM_STEP = 2;
	const LOCATION_TIMEOUT_MS = 6000;
	const TRAY_WIDTH = 640;
	const TRAY_GUTTER = 16;
	const TRAY_MIN_VIEWPORT = 900;
	const TRAY_SLIDE_MS = 320;
	const TRAY_DESKTOP_TOP = 96;
	const SKELETON_CARDS = [1, 2, 3, 4];
	const PRICE_STEP = 50;
	const MAX_GUESTS = 12;
	const HISTOGRAM_BINS = DEFAULT_MAX_NIGHTLY / PRICE_STEP;
	const FILTER_TYPE_LABELS = Object.fromEntries(STAY_TYPES.map((type) => [type, type]));

	const filters = $state({ ...DEFAULT_FILTERS });
	const pins = new Map();
	const search = createSearch();
	const NARROW_QUERY = '(max-width: 899px)';
	const rawWhere = $derived((page.url.searchParams.get('where') ?? '').trim());
	const where = $derived(rawWhere.toLowerCase());
	let narrow = $state(false);
	const sheetOpen = $derived(narrow && search.state.open !== null);
	const matchesWhere = (/** @type {{ location: string }} */ stay) =>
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
	const quickTypes = STAY_TYPES.filter((type) => type !== DEFAULT_FILTERS.type);
	const histogram = $derived.by(() => {
		const counts = Array.from({ length: HISTOGRAM_BINS }, () => 0);
		for (const stay of stays) {
			const bin = Math.min(HISTOGRAM_BINS - 1, Math.floor(nightlyPrice(stay) / PRICE_STEP));
			counts[bin] += 1;
		}
		const peak = Math.max(1, ...counts);
		return counts.map((count, index) => ({
			height: count ? Math.max(12, (count / peak) * 100) : 4,
			inRange:
				index * PRICE_STEP >= filters.minNightly && (index + 1) * PRICE_STEP <= filters.maxNightly
		}));
	});

	/** @type {HTMLDialogElement | undefined} */
	let dialogEl = $state();

	function openFilters() {
		dialogEl?.showModal();
	}
	function closeFilters() {
		dialogEl?.close();
	}
	/** @param {MouseEvent} event */
	function onDialogClick(event) {
		if (event.target === dialogEl) closeFilters();
	}
	/** @param {number} value */
	function setMin(value) {
		filters.minNightly = Math.min(value, filters.maxNightly - PRICE_STEP);
	}
	/** @param {number} value */
	function setMax(value) {
		filters.maxNightly = Math.max(value, filters.minNightly + PRICE_STEP);
	}

	const TRAY_STAGES = ['closed', 'half', 'full'];
	const TRAY_FULL_TOP = 8;
	const HALF_RATIO = 0.5;
	const SWIPE_THRESHOLD = 40;
	let trayStage = $state('half');
	const trayOpen = $derived(trayStage !== 'closed');
	let viewportHeight = $state(800);
	/** @type {number | null} */
	let dragTop = $state(null);
	let dragStartY = 0;
	let dragStartTop = 0;
	const stageTops = $derived({
		full: TRAY_FULL_TOP,
		half: viewportHeight * HALF_RATIO,
		closed: viewportHeight
	});
	const trayTop = $derived(
		dragTop ?? stageTops[/** @type {'full' | 'half' | 'closed'} */ (trayStage)]
	);

	const DRAG_START_DISTANCE = 6;
	let pressed = false;
	/** @type {HTMLElement | undefined} */
	let resultsEl = $state();

	/** @param {PointerEvent} event */
	function onTrayPointerDown(event) {
		if (!narrow) return;
		pressed = true;
		dragStartY = event.clientY;
		dragStartTop = trayTop;
	}
	/** @param {PointerEvent} event */
	function onTrayPointerMove(event) {
		if (!pressed) return;
		const delta = event.clientY - dragStartY;
		if (dragTop === null) {
			if (Math.abs(delta) < DRAG_START_DISTANCE) return;
			const inHeader = /** @type {HTMLElement} */ (event.target).closest('.tray-head');
			const listAtTop = (resultsEl?.scrollTop ?? 0) <= 0;
			const canDrag = inHeader || trayStage === 'half' || (delta > 0 && listAtTop);
			if (!canDrag) return;
			dragTop = trayTop;
			/** @type {HTMLElement} */ (event.currentTarget).setPointerCapture(event.pointerId);
		}
		dragTop = Math.min(viewportHeight, Math.max(TRAY_FULL_TOP, dragStartTop + delta));
	}
	/** @param {PointerEvent} event */
	function onTrayPointerUp(event) {
		pressed = false;
		if (dragTop === null) return;
		const delta = event.clientY - dragStartY;
		const index = TRAY_STAGES.indexOf(trayStage);
		if (delta > SWIPE_THRESHOLD) setStage(TRAY_STAGES[Math.max(0, index - 1)]);
		else if (delta < -SWIPE_THRESHOLD)
			setStage(TRAY_STAGES[Math.min(TRAY_STAGES.length - 1, index + 1)]);
		dragTop = null;
	}
	/** @param {string} stage */
	function setStage(stage) {
		trayStage = stage;
		if (stage === 'closed') {
			selectedId = null;
			hoveredId = null;
		}
	}
	/** @param {string} query */
	function openForQuery(query) {
		if (!query) return;
		setStage(window.innerWidth >= TRAY_MIN_VIEWPORT ? 'full' : 'half');
	}

	$effect(() => {
		const query = where;
		untrack(() => openForQuery(query));
	});

	$effect(() => {
		search.state.where = rawWhere;
	});

	$effect(() => {
		const media = matchMedia(NARROW_QUERY);
		narrow = media.matches;
		const update = (/** @type {MediaQueryListEvent} */ event) => (narrow = event.matches);
		media.addEventListener('change', update);
		return () => media.removeEventListener('change', update);
	});

	/** @param {SubmitEvent} event */
	function onSearchSubmit(event) {
		event.preventDefault();
		const params = new SvelteURLSearchParams();
		for (const [key, value] of new FormData(/** @type {HTMLFormElement} */ (event.target))) {
			if (typeof value === 'string' && value.trim()) params.set(key, value.trim());
		}
		search.closePanel();
		openForQuery(params.get('where') ?? '');
		goto(resolve(/** @type {'/map'} */ (`/map${params.size ? `?${params}` : ''}`)));
	}

	/** @param {PointerEvent} event */
	function closeSearchOnOutsideClick(event) {
		const target = /** @type {Element} */ (event.target);
		if (target.isConnected && !target.closest('[data-search-host]')) search.closePanel();
	}

	/** @param {KeyboardEvent} event */
	function closeSearchOnEscape(event) {
		if (event.key === 'Escape') search.closePanel();
	}

	function goBack() {
		if (window.history.length > 1) window.history.back();
		else goto(resolve('/'));
	}

	/** @param {string} type */
	function toggleType(type) {
		filters.type = /** @type {typeof filters.type} */ (
			filters.type === type ? DEFAULT_FILTERS.type : type
		);
	}

	/** @type {string | null} */
	let selectedId = $state(null);
	/** @type {string | null} */
	let hoveredId = $state(null);
	let saved = $state(/** @type {Record<string, boolean>} */ ({}));

	/**
	 * @param {string} id
	 */
	async function toggleSaved(id) {
		if (!(await isSignedIn()) && !(await requestSignIn())) return;
		saved[id] = !saved[id];
	}

	/** @type {HTMLElement | undefined} */
	let mapEl = $state();
	/** @type {any} */
	let coetMap = $state();

	let clusteredIds = $state(new Set());
	/** @type {{remove: () => void}[]} */
	let clusterMarkers = [];
	let clusterFrame = 0;

	function clearClusterMarkers() {
		for (const marker of clusterMarkers) marker.remove();
		clusterMarkers = [];
	}

	/** @param {{ids: string[], lat: number, lon: number}} group */
	function clusterBadge(group) {
		const badge = document.createElement('button');
		badge.type = 'button';
		badge.className = 'cluster';
		badge.textContent = clusterLabel(group.ids.length);
		badge.setAttribute('aria-label', `${group.ids.length} stays, zoom in`);
		badge.addEventListener('click', () => {
			const zoom = coetMap.map.getZoom() + CLUSTER_ZOOM_STEP;
			coetMap.fly(
				{ lat: group.lat, lon: group.lon, zoom, bearing: 0, pitch: 0 },
				{ duration: RECENTER_SECONDS / 2 }
			);
		});
		return badge;
	}

	function recluster() {
		if (!coetMap) return;
		const points = visible.map((stay) => ({
			id: stay.id,
			...stay.coords,
			...coetMap.project(stay.coords.lat, stay.coords.lon)
		}));
		const groups = clusterPoints(points).filter((group) => group.ids.length > 1);
		clearClusterMarkers();
		for (const group of groups) {
			clusterMarkers.push(
				coetMap.addMarker({
					lat: group.lat,
					lon: group.lon,
					element: clusterBadge(group),
					anchor: 'center'
				})
			);
		}
		clusteredIds = new Set(groups.flatMap((group) => group.ids));
	}

	function scheduleRecluster() {
		cancelAnimationFrame(clusterFrame);
		clusterFrame = requestAnimationFrame(recluster);
	}

	$effect(() => {
		if (!coetMap) return;
		void visible;
		recluster();
		coetMap.map.on('move', scheduleRecluster);
		return () => coetMap.map.off('move', scheduleRecluster);
	});

	$effect(() => {
		const shown = new Set(visible.map((stay) => stay.id));
		const highlighted = new Set([hoveredId, selectedId]);
		void coetMap;
		for (const [id, pin] of pins) {
			pin.style.display = shown.has(id) && !clusteredIds.has(id) ? '' : 'none';
			pin.classList.toggle('active', highlighted.has(id));
		}
	});

	$effect(() => {
		if (!coetMap) return;
		const wide = window.innerWidth >= TRAY_MIN_VIEWPORT;
		const left = trayOpen && wide ? TRAY_WIDTH + TRAY_GUTTER * 2 : 0;
		coetMap.map.easeTo({ padding: { left }, duration: TRAY_SLIDE_MS });
	});

	function clearFilters() {
		Object.assign(filters, DEFAULT_FILTERS, { amenities: [] });
	}
	/** @param {string} amenity */
	function toggleAmenity(amenity) {
		filters.amenities = filters.amenities.includes(amenity)
			? filters.amenities.filter((item) => item !== amenity)
			: [...filters.amenities, amenity];
	}

	/** @param {string} id */
	async function select(id) {
		selectedId = id;
		if (trayStage === 'closed') trayStage = 'half';
		await tick();
		document.getElementById(`stay-${id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
	}

	function closeTray() {
		setStage('closed');
	}

	/** @param {import('#lib/stays.js').Stay} stay */
	function pinFor(stay) {
		const pin = document.createElement('button');
		pin.type = 'button';
		pin.className = 'pin';
		pin.textContent = stay.total === null ? stay.title : formatUsd(nightlyPrice(stay));
		pin.setAttribute('aria-label', `${stay.title}, ${stay.location}`);
		pin.addEventListener('click', () => select(stay.id));
		pin.addEventListener('pointerenter', () => (hoveredId = stay.id));
		pin.addEventListener('pointerleave', () => (hoveredId = null));
		return pin;
	}

	onMount(() => {
		let cancelled = false;
		const scheme = window.matchMedia('(prefers-color-scheme: dark)');
		const repaint = () => coetMap?.setPalette(appleMapPalette());
		scheme.addEventListener('change', repaint);
		import('@coet/map').then(({ COETMap }) => {
			if (cancelled || !mapEl) return;
			const instance = new COETMap(mapEl, {
				camera: GLOBE_CAMERA,
				palette: appleMapPalette(),
				hillshade: false,
				atmosphere: false,
				attributionPosition: 'bottom-right',
				zoomRange: [MAP_MIN_ZOOM, MAP_MAX_ZOOM]
			});
			instance.map.scrollZoom.setWheelZoomRate(MAP_WHEEL_ZOOM_RATE);
			instance.map.scrollZoom.setZoomRate(MAP_TRACKPAD_ZOOM_RATE);
			for (const stay of stays) {
				const pin = pinFor(stay);
				pins.set(stay.id, pin);
				instance.addMarker({ ...stay.coords, element: pin, anchor: 'center' });
			}
			coetMap = instance;
		});
		return () => {
			cancelled = true;
			cancelAnimationFrame(clusterFrame);
			clearClusterMarkers();
			scheme.removeEventListener('change', repaint);
			coetMap?.destroy();
		};
	});

	/** @type {{lat: number, lon: number} | null} */
	let userCity = null;

	function currentPosition() {
		return new Promise((resolve) => {
			if (!navigator.geolocation) return resolve(null);
			navigator.geolocation.getCurrentPosition(
				({ coords }) => resolve({ lat: coords.latitude, lon: coords.longitude }),
				() => resolve(null),
				{ timeout: LOCATION_TIMEOUT_MS, maximumAge: 600000 }
			);
		});
	}

	const TILT_PITCH = 60;
	const TILT_MS = 600;
	let tilted = $state(false);

	function toggle3d() {
		if (!coetMap) return;
		const next = !tilted;
		tilted = next;
		coetMap.map.easeTo({ pitch: next ? TILT_PITCH : 0, duration: TILT_MS });
	}

	async function recenter() {
		userCity ??= /** @type {typeof userCity} */ (await currentPosition());
		const camera = userCity ? { ...userCity, zoom: CITY_ZOOM, bearing: 0, pitch: 0 } : GLOBE_CAMERA;
		tilted = false;
		coetMap?.fly(camera, { duration: RECENTER_SECONDS, altitudeStyle: 'overviewFirst' });
	}
</script>

<svelte:head>
	<title>Map · Better Guests</title>
</svelte:head>

<svelte:window
	bind:innerHeight={viewportHeight}
	onpointerdown={closeSearchOnOutsideClick}
	onkeydown={closeSearchOnEscape}
/>

<div
	class="page"
	class:tray-closed={!trayOpen}
	style:--tray-width="{TRAY_WIDTH}px"
	style:--tray-gutter="{TRAY_GUTTER}px"
	style:--tray-desktop-top="{TRAY_DESKTOP_TOP}px"
>
	<div bind:this={mapEl} class="map" role="application" aria-label="Map of stays"></div>
	{#if !coetMap}
		<div class="map-skeleton" aria-hidden="true"></div>
	{/if}

	{#if sheetOpen}
		<SearchSheet {search} />
	{/if}

	<header class="bar">
		<div class="bar-row">
			<a class="brand" href="/">
				<Stamp size={30} color="var(--bg-accent)" />
				<span class="wordmark">Better Guests</span>
			</a>
			<button type="button" class="round back" aria-label="Back" onclick={goBack}>
				<Icon name="back" size={22} />
			</button>
			<div class="search-slot" role="presentation" onsubmit={onSearchSubmit}>
				{#if !narrow}
					<SearchBar {search} />
				{/if}
				<button
					type="button"
					class="pill"
					aria-label="Edit search"
					onclick={() => search.openPanel('where')}
				>
					<span class="pill-title">{rawWhere ? `Homes in ${rawWhere}` : 'Homes anywhere'}</span>
					<span class="pill-sub"
						>{search.whenText || 'Anytime'} · {search.whoText || 'Add guests'}</span
					>
				</button>
			</div>
			<div class="bar-actions">
				<Button variant="secondary" size="sm" onclick={openFilters}>
					Filters{activeFilterCount ? ` · ${activeFilterCount}` : ''}
				</Button>
				<Button variant="secondary" size="sm" onclick={toggle3d} aria-pressed={tilted}>
					{tilted ? '2D' : '3D'}
				</Button>
				<Button variant="secondary" size="sm" onclick={recenter}>Recenter</Button>
			</div>
			<button
				type="button"
				class="round filter-icon"
				aria-label="Filters{activeFilterCount ? `, ${activeFilterCount} active` : ''}"
				onclick={openFilters}
			>
				<Icon name="sliders" size={22} />
				{#if activeFilterCount}
					<span class="filter-badge" aria-hidden="true">{activeFilterCount}</span>
				{/if}
			</button>
		</div>
		<div class="chips" role="group" aria-label="Quick filters">
			<button type="button" class="chip" aria-pressed={tilted} onclick={toggle3d}
				>{tilted ? '2D' : '3D'}</button
			>
			<button type="button" class="chip" onclick={recenter}>Recenter</button>
			{#each quickTypes as type (type)}
				<button
					type="button"
					class="chip"
					aria-pressed={filters.type === type}
					onclick={() => toggleType(type)}
				>
					{type}
				</button>
			{/each}
		</div>
	</header>

	<aside
		class="tray"
		class:open={trayOpen}
		class:full={trayStage === 'full'}
		ondragstart={(event) => event.preventDefault()}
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
					<ListingCard
						href="/stays/{stay.id}"
						title={stay.title}
						imageUrl={stay.photos[0]}
						meta={stay.meta}
						rating={stay.rating}
						reviewCount={stay.reviewCount}
						price={stay.total === null ? undefined : formatUsd(nightlyPrice(stay))}
						was={stay.totalWas === null ? undefined : formatUsd(nightlyWas(stay))}
						saving={savingLabel(stay) || undefined}
						badge={stay.badge}
						favorite={!!saved[stay.id]}
						onfavoritetoggle={() => toggleSaved(stay.id)}
					/>
				</li>
			{/each}
			{#if coetMap && visible.length === 0}
				<li class="empty">
					<Icon name="pin" size={32} />
					<strong class="serif">No stays here yet</strong>
					<span>Try a different place or loosen your filters.</span>
				</li>
			{/if}
		</ul>
	</aside>

	<button
		type="button"
		class="tray-handle"
		class:visible={!trayOpen}
		inert={trayOpen}
		aria-label="Show {visible.length} {visible.length === 1 ? 'stay' : 'stays'}"
		onclick={() => setStage('half')}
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
							onclick={() => toggleAmenity(option.key)}
						>
							<span class="tile-art">
								{#if option.image}
									<img src={option.image} alt="" width="72" height="72" />
								{:else}
									<Icon name={option.icon ?? ''} size={44} />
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
							onclick={() => (filters.type = /** @type {typeof filters.type} */ (option))}
						>
							{FILTER_TYPE_LABELS[/** @type {keyof typeof FILTER_TYPE_LABELS} */ (option)]}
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
						oninput={(event) => setMin(event.currentTarget.valueAsNumber)}
					/>
					<input
						type="range"
						aria-label="Maximum nightly price"
						min="0"
						max={DEFAULT_MAX_NIGHTLY}
						step={PRICE_STEP}
						value={filters.maxNightly}
						oninput={(event) => setMax(event.currentTarget.valueAsNumber)}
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
								onchange={(event) => setMin(event.currentTarget.valueAsNumber || 0)}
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
								onchange={(event) =>
									setMax(event.currentTarget.valueAsNumber || DEFAULT_MAX_NIGHTLY)}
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
			<Button variant="accent" onclick={closeFilters}>
				Show {visible.length}
				{visible.length === 1 ? 'stay' : 'stays'}
			</Button>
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
	.bar {
		position: absolute;
		top: 16px;
		left: 16px;
		right: 16px;
		z-index: 4;
		pointer-events: none;
	}
	.bar-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}
	.bar-row > :global(*),
	.chips {
		pointer-events: auto;
	}
	.bar-actions {
		display: flex;
		gap: 8px;
	}
	.search-slot {
		flex: 1 1 auto;
		min-width: 0;
		max-width: 620px;
	}
	.search-slot :global(.xbar) {
		height: 56px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	.search-slot :global(.xfield) {
		padding: 0 18px;
	}
	.search-slot :global(.leather.xsearch) {
		padding: 0 18px;
	}
	.pill,
	.round,
	.chips {
		display: none;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
		user-select: none;
		-webkit-user-select: none;
		padding: 8px 16px 8px 12px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-glass);
		box-shadow: var(--bg-shadow-raised);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
		color: var(--bg-ink);
		text-decoration: none;
	}
	.wordmark {
		font-family: var(--bg-sans);
		font-weight: 700;
		letter-spacing: -0.04em;
		text-transform: lowercase;
		color: var(--bg-accent);
		font-size: 22px;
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
		.page.tray-closed :global(.maplibregl-ctrl-bottom-right) {
			bottom: calc(52px + 4px);
		}
		.page.tray-closed :global(.maplibregl-ctrl-attrib.maplibregl-compact) {
			margin-bottom: 0;
		}
	}
	.tray:not(.full) .results {
		overflow-y: hidden;
		touch-action: none;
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
	@media (max-width: 1099px) {
		.wordmark {
			display: none;
		}
	}
	@media (max-width: 899px) {
		.bar {
			top: 0;
			left: 0;
			right: 0;
			z-index: 2;
			padding: 12px 0 0;
		}
		.bar-row {
			gap: 8px;
			padding: 0 12px;
		}
		.brand,
		.bar-actions,
		.search-slot :global(.host) {
			display: none;
		}
		.search-slot {
			flex: 1 1 auto;
			max-width: none;
		}
		.round {
			position: relative;
			display: flex;
			flex: 0 0 auto;
			align-items: center;
			justify-content: center;
			width: 44px;
			height: 44px;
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
		.pill {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 2px;
			box-sizing: border-box;
			width: 100%;
			height: 56px;
			padding: 0 20px;
			border: 1px solid var(--bg-secondary-border);
			border-radius: var(--bg-radius-pill);
			background: var(--bg-card);
			box-shadow: var(--bg-shadow-raised);
			color: var(--bg-ink);
			font: inherit;
			cursor: pointer;
		}
		.pill-title,
		.pill-sub {
			max-width: 100%;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.pill-title {
			font-size: 15px;
			font-weight: 600;
		}
		.pill-sub {
			color: var(--bg-ink-3);
			font-size: 13px;
		}
		.chips {
			display: flex;
			gap: 8px;
			padding: 12px 12px 4px;
			overflow-x: auto;
			overscroll-behavior-x: contain;
			scrollbar-width: none;
		}
		.chips::-webkit-scrollbar {
			display: none;
		}
		.chip {
			flex: 0 0 auto;
			height: 36px;
			padding: 0 16px;
			border: 0;
			border-radius: var(--bg-radius-pill);
			background: var(--bg-card);
			box-shadow: var(--bg-shadow-raised);
			color: var(--bg-ink);
			font: inherit;
			font-size: 14px;
			font-weight: 500;
			white-space: nowrap;
			cursor: pointer;
			transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
		}
		.chip[aria-pressed='true'] {
			background: var(--bg-primary);
			color: var(--bg-on-primary);
		}
		.pill:focus-visible,
		.round:focus-visible,
		.chip:focus-visible {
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
	.empty strong {
		color: var(--bg-ink);
		font-size: 20px;
	}

	.filter-dialog {
		width: min(750px, calc(100% - 32px));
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
		justify-content: flex-start;
		height: 96px;
		padding: 0 32px;
		flex-shrink: 0;
	}
	.dialog-head .close {
		position: absolute;
		top: 20px;
		right: 20px;
		width: 36px;
		height: 36px;
	}
	.dialog-title {
		margin: 0;
		font-family: var(--bg-serif);
		font-size: 36px;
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
		width: 6px;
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
		display: flex;
		gap: 16px;
		margin: 0 -32px;
		padding: 2px 32px 4px;
		overflow-x: auto;
		scroll-snap-type: x proximity;
		scroll-padding: 0 32px;
		scrollbar-width: none;
	}
	.tiles::-webkit-scrollbar {
		display: none;
	}
	.tile {
		flex: 0 0 calc((100% - 64px - 32px) / 3);
		min-width: 150px;
		scroll-snap-align: start;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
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
		aspect-ratio: 4 / 3;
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
		font-size: 16px;
		font-weight: 500;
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
			transform var(--bg-hover-time) var(--bg-hover-ease),
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	:global(.pin:hover),
	:global(.pin.active) {
		z-index: 3;
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow:
			0 0 0 2px var(--bg-primary),
			var(--bg-shadow-raised);
		transform: scale(1.1);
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
		transition: transform var(--bg-hover-time) var(--bg-hover-ease);
	}
	:global(.cluster:hover) {
		transform: scale(1.1);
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
