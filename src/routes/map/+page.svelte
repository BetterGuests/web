<script lang="ts">
	import { dependOn } from '#lib/ui/dependOn.ts';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { guestDiscountPercent } from '#lib/stays/guestDiscounts.svelte.ts';
	import { isNewListing } from '#lib/stays/newListing.ts';
	import { onMount, tick, untrack } from 'svelte';
	import type { COETMap } from '@coet/map';
	import { findPlace, type FoundPlace } from '#lib/stays/reverseAddress.ts';
	import { destinationNamed } from '#lib/stays/destinations.ts';
	import { macroRegionNamed, placeAround, staysInMacroRegion } from '#lib/stays/macroRegions.ts';
	import { fade, fly, type TransitionConfig } from 'svelte/transition';
	import { cubicOut, sineInOut } from 'svelte/easing';
	import { afterNavigate, goto, refreshAll, snapshot } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { MediaQuery, SvelteSet, SvelteURLSearchParams } from 'svelte/reactivity';
	import { Banner, Button, ListingCard, ListingCardSkeleton } from '#lib/brand/index.ts';
	import { toggleSavedStay } from '#lib/stays/saveToWishlist.svelte.ts';
	import { isSaved } from '#lib/stays/wishlists.svelte.ts';
	import BaseMap from '#lib/components/BaseMap.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import StayFiltersOverlay from '#lib/components/StayFiltersOverlay.svelte';
	import { motionMs, prefersReducedMotion } from '#lib/ui/motion.ts';
	import PinCard from '#lib/components/PinCard.svelte';
	import { showToast } from '#lib/ui/toast.svelte.ts';
	import { UserLocation } from '#lib/stays/userLocation.svelte.ts';
	import {
		GLIDE_MS,
		accuracyPixels,
		easeOutCubic,
		failureMessage,
		glideStart,
		locateZoom,
		type Fix
	} from '#lib/stays/geolocate.ts';
	import { distanceKm } from '#lib/stays/geo.ts';
	import {
		FLING_VELOCITY,
		releaseVelocity,
		resistedTop,
		stageAfterRelease,
		type DragSample
	} from '#lib/ui/sheetRelease.ts';
	import { readViewed, rememberViewed, stayIdFromHref } from '#lib/stays/viewedStays.ts';
	import { pullsSheetDown } from '#lib/ui/pullSheet.ts';
	import StateScreen from '#lib/components/StateScreen.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import { createSearch } from '#lib/stays/search.svelte.ts';
	import { guestsFromText, whenFromText } from '#lib/stays/searchText.ts';
	import type { PageData } from './$types';
	import { clusterLabel, clusterPoints } from '#lib/stays/cluster.ts';
	import type { Cluster, LatLon, Stay } from '#lib/stays/types.ts';
	import { MAP_MAX_ZOOM, MAP_MIN_ZOOM } from '#lib/stays/mapZoom.ts';
	import { zoomForVisibleGlobeRadius } from '#lib/stays/globeGlow.ts';
	import {
		NEARBY_KM,
		centroid,
		nearbyPoints,
		nearestTo,
		spreadZoom
	} from '#lib/stays/spreadZoom.ts';
	import { SPIN_MAX_ZOOM, spinGlobe, type GlobeSpin } from '#lib/stays/globeSpin.ts';
	import { MapTilt } from '#lib/stays/mapTilt.svelte.ts';
	import { DEFAULT_FILTERS, countActiveFilters, matchesFilters } from '#lib/stays/stayFilters.ts';
	import { filterKey, filtersFromParams } from '#lib/stays/smartSearch.ts';
	import {
		discountLabel,
		formatUsd,
		nightlyPrice,
		nightlyWas,
		savingLabel,
		savingPercent,
		stayBadge
	} from '#lib/stays/stayPricing.ts';
	import {
		boundsParam,
		emptyState,
		parseBounds,
		type Bounds,
		type DestinationResult
	} from '#lib/stays/destinationSearch.ts';
	import { searchDestination } from '#lib/stays/destinationSearchApi.ts';
	import { toStay } from '#lib/stays/stays.ts';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	const stays = $derived(data.stays);

	const GLOBE_CAMERA = { lat: 20, lon: -95, zoom: MAP_MIN_ZOOM + 0.15, bearing: 0, pitch: 0 };
	const GLOBE_FILL = 0.78;
	const RECENTER_SECONDS = 1.2;
	const CITY_ZOOM = 10.5;
	const PLACE_PADDING = 48;
	const GLOBE_CLICK_KM = 2500;
	const GLOBE_CLICK_FALLBACK_ZOOM = 5;
	const MIN_SPREAD_STEP = 0.5;
	const CLUSTER_ZOOM_MS = 700;
	const CLUSTER_ZOOM_MS_PER_LEVEL = 200;
	const CLUSTER_ZOOM_MAX_MS = 1800;
	const CLUSTER_FADE_MS = 220;
	const PREVIEW_ENTER_MS = 180;
	const PREVIEW_EXIT_MS = 120;
	const PREVIEW_START_SCALE = 0.94;
	const LOCATE_FLY_SECONDS = 1.4;
	const LOCATE_HOP_MS = 800;
	const LOCATE_FAR_KM = 150;
	const MAX_ACCURACY_PX = 1200;
	const TRAY_SNAP_MS = 320;
	const TRAY_FLING_MS = 250;
	const RUBBER_BAND_PX = 120;
	const PIN_STAGGER_MAX = 14;
	const CARD_PAN_MS = 380;
	const CARD_GAP = 28;
	const CARD_TOP_ROOM = 56;
	const PIN_HALF = 20;
	const PIN_EDGE = 44;
	const SHAKE_MS = 300;
	const TRAY_WIDTH = 480;
	const SPLIT_GAP = 48;
	const SPLIT_PAGE_TOP = 32;
	const TRAY_SLIDE_MS = 320;
	const SITE_BAR_HEIGHT = 81;
	const TRAY_DESKTOP_TOP = SITE_BAR_HEIGHT + SPLIT_PAGE_TOP;
	const SKELETON_CARDS = [1, 2, 3, 4, 5, 6];
	const RESULTS_PAGE_SIZE = 12;
	const RESULTS_PREFETCH_MARGIN = '600px';
	const MAX_CARD_PHOTOS = 8;
	const PREVIEW_WIDTH = 220;
	const PREVIEW_ROOM_ABOVE = 300;
	const PREVIEW_GAP = 12;
	const PREVIEW_EDGE = 12;
	const PREVIEW_HIDE_DELAY_MS = 120;

	const filters = $state({ ...DEFAULT_FILTERS });
	let pins: Record<string, HTMLElement> = {};
	const search = createSearch();
	const NARROW_QUERY = '(max-width: 899px)';
	const rawWhere = $derived((page.url.searchParams.get('where') ?? '').trim());
	const rawWhen = $derived(page.url.searchParams.get('dates') ?? '');
	const rawGuests = $derived(page.url.searchParams.get('guests') ?? '');
	const where = $derived(rawWhere.toLowerCase());
	let narrow = $state(false);
	let mapFailed = $state<boolean>(false);
	let placeFound = $state(false);
	const macroRegion = $derived(macroRegionNamed(rawWhere));
	const regionIds = $derived(
		macroRegion ? new Set(staysInMacroRegion(stays, macroRegion).map((stay) => stay.id)) : null
	);
	const matchesWhere = (stay: { id: string; location: string }) =>
		regionIds
			? regionIds.has(stay.id)
			: !where || placeFound || stay.location.toLowerCase().includes(where);

	// The server decides which homes a place or map box holds
	// (GET /api/v1/listings/search). The page only applies the filter chips.
	const rawBbox = $derived(page.url.searchParams.get('bbox'));
	const areaBox = $derived(parseBounds(rawBbox));
	let result = $state<DestinationResult | null>(null);
	let serverSearch = $state(true);
	let searching = $state(false);
	let searchFailed = $state(false);
	let retryTick = $state(0);
	const resultStays = $derived(result ? result.listings.map((listing) => toStay(listing)) : []);
	const searchActive = $derived(serverSearch && !macroRegion && (!!rawWhere || !!areaBox));
	const visible = $derived(
		result && searchActive
			? resultStays.filter((stay) => matchesFilters(stay, filters))
			: stays.filter((stay) => matchesWhere(stay) && matchesFilters(stay, filters))
	);
	let areaIds = $state<ReadonlySet<string> | null>(null);
	const listed = $derived(
		areaIds && !(result && searchActive) ? visible.filter((stay) => areaIds?.has(stay.id)) : visible
	);
	const empty = $derived(
		emptyState(result, rawWhere, !!result && result.listings.length > 0 && visible.length === 0)
	);
	let searchSeq = 0;

	$effect(() => {
		const query = rawWhere;
		const box = areaBox;
		const when = rawWhen;
		const who = rawGuests;
		dependOn(retryTick);
		if (!searchActive) {
			result = null;
			searchFailed = false;
			searching = false;
			return;
		}
		const controller = new AbortController();
		const seq = ++searchSeq;
		searching = true;
		searchFailed = false;
		const dates = whenFromText(when, new Date());
		const exact = dates.dateMode === 'dates' && dates.flex === 'exact';
		const party = guestsFromText(who);
		searchDestination(
			{
				where: query,
				...(box ? { bbox: box } : {}),
				guests: party.adults + party.children,
				checkIn: exact ? dates.start : null,
				checkOut: exact ? dates.end : null
			},
			controller.signal
		)
			.then((found) => {
				if (seq !== searchSeq) return;
				if (found === null) {
					serverSearch = false;
					return;
				}
				result = found;
			})
			.catch(() => {
				if (seq !== searchSeq || controller.signal.aborted) return;
				searchFailed = true;
			})
			.finally(() => {
				if (seq === searchSeq) searching = false;
			});
		return () => {
			controller.abort();
		};
	});
	let resultsLimit = $state(RESULTS_PAGE_SIZE);
	let moreSentinel = $state<HTMLElement>();
	const shownResults = $derived(listed.slice(0, resultsLimit));
	const hasMoreResults = $derived(resultsLimit < listed.length);

	let pendingRestore: { scroll: number; limit: number } | null = null;

	$effect(() => {
		dependOn(listed);
		untrack(() => {
			const restore = pendingRestore;
			if (restore && listed.length > 0) {
				pendingRestore = null;
				resultsLimit = Math.max(restore.limit, RESULTS_PAGE_SIZE);
				requestAnimationFrame(() => {
					if (resultsEl) resultsEl.scrollTop = restore.scroll;
				});
				return;
			}
			if (!restore) resultsLimit = RESULTS_PAGE_SIZE;
		});
	});

	// Coming back from a stay restores the list scroll, list size and tray.
	snapshot<{ scroll: number; limit: number; stage: TrayStage }>({
		id: 'map-results',
		capture: () => ({ scroll: resultsEl?.scrollTop ?? 0, limit: resultsLimit, stage: trayStage }),
		restore: (saved) => {
			trayStage = saved.stage;
			pendingRestore = { scroll: saved.scroll, limit: saved.limit };
		}
	});

	$effect(() => {
		const sentinel = moreSentinel;
		const root = resultsEl;
		if (!sentinel || !root) return;
		dependOn(resultsLimit);
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) resultsLimit += RESULTS_PAGE_SIZE;
			},
			{ root, rootMargin: `0px 0px ${RESULTS_PREFETCH_MARGIN} 0px` }
		);
		observer.observe(sentinel);
		return () => {
			observer.disconnect();
		};
	});

	const activeFilterCount = $derived(countActiveFilters(filters));
	const EXACT_COUNT_LIMIT = 99;
	function staysCountLabel(count: number) {
		if (count <= EXACT_COUNT_LIMIT) return `${count} ${count === 1 ? 'stay' : 'stays'}`;
		return `${EXACT_COUNT_LIMIT}+ stays`;
	}
	const placeName = $derived(
		areaBox ? 'this map area' : (result?.destination?.name ?? '') || rawWhere
	);
	const trayHeading = $derived(
		`${staysCountLabel(listed.length)}${placeName ? ` in ${placeName}` : ''}`
	);
	let filtersOpen = $state(false);

	function openFilters() {
		filtersOpen = true;
	}

	const TRAY_ORDER = ['full', 'half', 'closed'] as const;
	type TrayStage = (typeof TRAY_ORDER)[number];
	const TRAY_FULL_TOP = SITE_BAR_HEIGHT + 8;
	const phone = new MediaQuery('(max-width: 720px)');
	const barHeight = SITE_BAR_HEIGHT;
	const HALF_RATIO = 0.5;
	const PEEK_HEIGHT = 84;
	let trayStage = $state<TrayStage>('half');
	const trayOpen = $derived(trayStage !== 'closed');
	const peeking = $derived(narrow && !trayOpen);
	const staysLabel = $derived(`${listed.length} ${listed.length === 1 ? 'stay' : 'stays'}`);
	let liveHeight = $state(800);
	let frozenHeight = $state<number | null>(null);
	// The mobile URL bar resizes innerHeight mid-gesture; hold it steady while the tray is pressed.
	const viewportHeight = $derived(frozenHeight ?? liveHeight);
	let viewportWidth = $state(1280);
	let mapWidth = $state(0);
	let mapHeight = $state(0);
	let dragTop = $state<number | null>(null);
	let dragStartY = 0;
	let dragStartX = 0;
	let pressedOnPhotos = false;
	let dragStartTop = 0;
	let dragSamples: DragSample[] = [];
	let snapMs = $state(TRAY_SNAP_MS);
	const BAR_RETURN_SCROLL = 8;
	let scrolledPastBar = $state(false);
	const phoneList = $derived(phone.current && trayStage === 'full');
	const barTucked = $derived(
		narrow && !phone.current && trayStage === 'full' && scrolledPastBar && !filtersOpen
	);
	const narrowFullTop = $derived(phone.current ? SITE_BAR_HEIGHT : barTucked ? 0 : barHeight);
	const stageTops = $derived({
		full: narrow ? narrowFullTop : TRAY_FULL_TOP,
		half: viewportHeight * HALF_RATIO,
		closed: narrow ? viewportHeight - PEEK_HEIGHT : viewportHeight
	});
	const trayTop = $derived(dragTop ?? stageTops[trayStage]);

	const DRAG_START_DISTANCE = 6;
	let pressed = false;
	let resultsEl = $state<HTMLElement>();
	let trayEl = $state<HTMLElement>();

	function holdListForPull(list: HTMLElement) {
		let startX = 0;
		let startY = 0;
		const start = (event: TouchEvent) => {
			startX = event.touches[0]?.clientX ?? 0;
			startY = event.touches[0]?.clientY ?? 0;
		};
		const move = (event: TouchEvent) => {
			const touch = event.touches[0];
			if (!touch || !narrow || trayStage !== 'full' || !event.cancelable) return;
			const deltaX = touch.clientX - startX;
			const deltaY = touch.clientY - startY;
			if (dragTop !== null || pullsSheetDown(deltaX, deltaY, list.scrollTop)) {
				event.preventDefault();
			}
		};
		list.addEventListener('touchstart', start, { passive: true });
		list.addEventListener('touchmove', move, { passive: false });
		return () => {
			list.removeEventListener('touchstart', start);
			list.removeEventListener('touchmove', move);
		};
	}

	function onResultsScroll(event: Event & { currentTarget: HTMLElement }) {
		const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
		if (scrollTop <= BAR_RETURN_SCROLL) scrolledPastBar = false;
		else if (scrollTop > barHeight && scrollHeight - clientHeight > barHeight * 2) {
			scrolledPastBar = true;
		}
	}

	function onTrayPointerDown(event: PointerEvent) {
		if (!narrow || !event.isPrimary || event.button !== 0) return;
		pressed = true;
		frozenHeight = liveHeight;
		dragStartY = event.clientY;
		dragStartX = event.clientX;
		dragSamples = [{ y: event.clientY, time: event.timeStamp }];
		pressedOnPhotos = event.target instanceof Element && !!event.target.closest('.track');
		dragStartTop = trayTop;
	}
	function onTrayPointerMove(event: PointerEvent) {
		if (!pressed) return;
		const delta = event.clientY - dragStartY;
		if (dragTop === null) {
			// A sideways swipe on a card's photos belongs to the photo carousel, not the tray.
			if (pressedOnPhotos && Math.abs(event.clientX - dragStartX) > Math.abs(delta)) {
				pressed = false;
				frozenHeight = null;
				return;
			}
			if (Math.abs(delta) < DRAG_START_DISTANCE) return;
			const inHeader = event.target instanceof Element && !!event.target.closest('.tray-head');
			const listAtTop = (resultsEl?.scrollTop ?? 0) <= 0;
			const canDrag = inHeader || trayStage !== 'full' || (delta > 0 && listAtTop);
			if (!canDrag) return;
			dragTop = trayTop;
			trayEl?.setPointerCapture(event.pointerId);
		}
		dragSamples = [...dragSamples.slice(-7), { y: event.clientY, time: event.timeStamp }];
		// Past the lowest stop the sheet keeps following the finger, but with growing resistance.
		dragTop = Math.max(
			stageTops.full,
			resistedTop(dragStartTop + delta, stageTops.full, stageTops.closed, RUBBER_BAND_PX)
		);
	}
	function onTrayPointerUp(event: PointerEvent) {
		if (!pressed) return;
		pressed = false;
		if (dragTop !== null) {
			// A flick carries on past the point the finger left; a slow drag settles on the nearest stop.
			const velocity = releaseVelocity(dragSamples, event.timeStamp);
			const next = stageAfterRelease(TRAY_ORDER, stageTops, {
				start: trayStage,
				top: dragTop,
				velocity,
				delta: event.clientY - dragStartY
			});
			snapMs = Math.abs(velocity) > FLING_VELOCITY ? TRAY_FLING_MS : TRAY_SNAP_MS;
			if (next !== trayStage) setStage(next);
			dragTop = null;
		}
		frozenHeight = null;
	}
	function setStage(stage: TrayStage) {
		if (phone.current && stage !== 'full') resultsEl?.scrollTo({ top: 0 });
		trayStage = stage;
		if (stage === 'closed') {
			selectedId = null;
			hoveredId = null;
		}
	}
	function openForQuery(query: string) {
		if (!query) return;
		setStage('half');
	}

	$effect(() => {
		if (!narrow && trayStage !== 'half') setStage('half');
	});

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
		Object.assign(search.state, whenFromText(rawWhen, new Date()), {
			guests: guestsFromText(rawGuests)
		});
	});

	const urlFilters = $derived(filterKey(page.url.searchParams));

	$effect(() => {
		dependOn(urlFilters);
		untrack(() => {
			Object.assign(filters, filtersFromParams(page.url.searchParams));
		});
	});

	afterNavigate(() => {
		search.closePanel();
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
		framedFor = '';
		movedByUser = false;
		const target = params.size ? resolve(`/map?${params.toString()}`) : resolve('/map');
		// A new place is a new history entry, so Back returns to the last search.
		void goto(target, { replace: !params.get('where') });
	}

	function onSearchClear() {
		search.clearAll();
		search.closePanel();
		openForQuery('');
		movedByUser = false;
		void goto(resolve('/map'), { replace: true });
	}

	function withParams(change: (params: URLSearchParams) => void) {
		const params = new URLSearchParams(page.url.search);
		change(params);
		return resolve(params.size ? `/map?${params.toString()}` : '/map');
	}

	function searchThisArea() {
		const map = coetMap?.map;
		if (!map) return;
		// Only the part of the map the guest can see: not under the list or the bar.
		const canvas = map.getCanvas();
		const padding = mapPadding();
		const corner = map.unproject([padding.left, padding.top]);
		const far = map.unproject([canvas.clientWidth, canvas.clientHeight]);
		const area: Bounds = {
			west: Math.min(corner.lng, far.lng),
			south: Math.min(corner.lat, far.lat),
			east: Math.max(corner.lng, far.lng),
			north: Math.max(corner.lat, far.lat)
		};
		movedByUser = false;
		void goto(
			withParams((params) => {
				params.delete('where');
				params.delete('map');
				params.set('bbox', boundsParam(area));
			})
		);
	}

	function runEmptyAction() {
		switch (empty.action) {
			case 'clear_filters':
				clearFilters();
				break;
			case 'clear_dates':
				void goto(
					withParams((params) => {
						params.delete('dates');
					}),
					{ replace: true }
				);
				break;
			case 'fewer_guests':
				search.openPanel('who');
				break;
			case 'zoom_out':
				coetMap?.map.zoomOut();
				break;
			case 'retry':
				retryTick += 1;
				break;
		}
	}

	const EMPTY_ACTION_LABELS = {
		clear_filters: 'Clear filters',
		clear_dates: 'Change dates',
		fewer_guests: 'Change guests',
		zoom_out: 'Zoom out',
		retry: 'Try again'
	} as const;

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
	const previewStay = $derived(
		preview ? [...stays, ...resultStays].find((stay) => stay.id === preview?.id) : undefined
	);
	// On a phone a tapped pin opens a card docked at the bottom, as the big map apps do.
	let cardId = $state<string | null>(null);
	let cardHeight = $state(0);
	const cardStay = $derived(
		cardId ? [...stays, ...resultStays].find((stay) => stay.id === cardId) : undefined
	);
	const viewed = readViewed();

	function previewIn(_node: Element): TransitionConfig {
		const drift = preview?.below ? -6 : 6;
		return {
			duration: motionMs(PREVIEW_ENTER_MS),
			easing: cubicOut,
			css: (t: number, u: number) =>
				`opacity: ${Math.min(1, t * 1.6)}; transform: translateY(${u * drift}px) scale(${PREVIEW_START_SCALE + (1 - PREVIEW_START_SCALE) * t})`
		};
	}

	function openStay(id: string) {
		viewed.add(id);
		pins[id]?.classList.add('viewed');
		rememberViewed(id);
		void goto(resolve('/stays/[id]', { id }));
	}

	function noteViewed(event: MouseEvent) {
		const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
		const id = link
			? stayIdFromHref(new URL(link.getAttribute('href') ?? '', window.location.href).pathname)
			: null;
		if (!id) return;
		viewed.add(id);
		pins[id]?.classList.add('viewed');
		rememberViewed(id);
	}

	function openCard(id: string) {
		spin?.hold();
		hoveredId = null;
		preview = null;
		setStage('closed');
		selectedId = id;
		cardId = id;
		void revealPin(id);
	}

	function closeCard() {
		if (cardId === null) return;
		cardId = null;
		selectedId = null;
		spin?.release();
	}

	// Slide the map just enough that the pin stays visible above the card, never more.
	async function revealPin(id: string) {
		await tick();
		await new Promise<void>((done) => {
			requestAnimationFrame(() => {
				done();
			});
		});
		const map = coetMap;
		const stay = [...stays, ...resultStays].find((candidate) => candidate.id === id);
		if (!map || !stay) return;
		const canvas = map.map.getCanvas();
		const point = map.project(stay.coords.lat, stay.coords.lon);
		const top = barHeight + CARD_TOP_ROOM + PIN_HALF;
		const bottom = canvas.clientHeight - cardHeight - CARD_GAP - PIN_HALF;
		const inside =
			point.y >= top &&
			point.y <= bottom &&
			point.x >= PIN_EDGE &&
			point.x <= canvas.clientWidth - PIN_EDGE;
		if (inside || bottom <= top) return;
		map.map.panBy([point.x - canvas.clientWidth / 2, point.y - (top + bottom) / 2], {
			duration: motionMs(CARD_PAN_MS),
			easing: easeOutCubic,
			essential: true
		});
	}

	$effect(() => {
		if (cardId !== null && (!narrow || trayStage !== 'closed')) untrack(closeCard);
	});

	function onWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') closeCard();
	}

	function showPreview(id: string, pin: HTMLElement) {
		clearTimeout(previewTimer);
		hoveredId = id;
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

	let coetMap = $state<COETMap>();
	let spin: GlobeSpin | undefined;
	const resultsReady = $derived(Boolean(coetMap) || mapFailed);

	$effect(() => {
		if (!mapFailed) return;
		untrack(() => {
			setStage('full');
		});
	});

	function reloadPage() {
		window.location.reload();
	}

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

	function viewportSize(map: COETMap) {
		const canvas = map.map.getCanvas();
		const padding = mapPadding();
		return {
			width: canvas.clientWidth - padding.left,
			height: canvas.clientHeight - padding.top - padding.bottom
		};
	}

	function visiblePoints() {
		return visible.map((stay) => ({ id: stay.id, ...stay.coords }));
	}

	// The zoom that pulls the most of the clump's own homes apart, centred on
	// the clump: tapping a group opens that group, not whatever sits nearby.
	function splitZoom(map: COETMap, group: Cluster) {
		const center = { lat: group.lat, lon: group.lon };
		const members = new Set(group.ids);
		const homes = visiblePoints().filter((point) => members.has(point.id));
		return spreadZoom(homes, center, viewportSize(map), {
			minZoom: Math.min(map.map.getZoom() + MIN_SPREAD_STEP, MAP_MAX_ZOOM),
			maxZoom: MAP_MAX_ZOOM
		});
	}

	function zoomIntoHomesNear(map: COETMap, around: LatLon, reach: number) {
		const anchor = nearestTo(nearbyPoints(visiblePoints(), around, reach), around);
		if (!anchor) return false;
		const local = nearbyPoints(visiblePoints(), anchor, NEARBY_KM);
		const center = centroid(local) ?? anchor;
		map.fly(
			{
				...center,
				zoom: spreadZoom(local, center, viewportSize(map), {
					minZoom: Math.min(map.map.getZoom() + MIN_SPREAD_STEP, MAP_MAX_ZOOM),
					maxZoom: MAP_MAX_ZOOM
				}),
				bearing: 0,
				pitch: 0
			},
			{ duration: RECENTER_SECONDS, altitudeStyle: 'overviewFirst' }
		);
		return true;
	}

	function clusterBadge(map: COETMap, group: Cluster) {
		const badge = document.createElement('button');
		badge.type = 'button';
		badge.className = 'cluster entering';
		badge.textContent = clusterLabel(group.ids.length);
		badge.setAttribute('aria-label', `${group.ids.length} stays, zoom in`);
		badge.addEventListener('click', () => {
			map.cancelFlight();
			const zoom = splitZoom(map, group);
			map.map.easeTo({
				center: [group.lon, group.lat],
				zoom,
				bearing: 0,
				pitch: 0,
				// Longer for bigger dives, and a soft start and landing.
				duration: Math.min(
					CLUSTER_ZOOM_MAX_MS,
					CLUSTER_ZOOM_MS + CLUSTER_ZOOM_MS_PER_LEVEL * Math.abs(zoom - map.map.getZoom())
				),
				easing: sineInOut,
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

	function updateAreaIds() {
		const map = coetMap;
		if (!map) return;
		const canvas = map.map.getCanvas();
		const left = 0;
		const bounds = map.map.getBounds();
		const ids = new SvelteSet<string>();
		for (const stay of stays) {
			const { lat, lon } = stay.coords;
			if (!bounds.contains([lon, lat])) continue;
			const point = map.project(lat, lon);
			if (point.x < left || point.x > canvas.clientWidth) continue;
			if (point.y < 0 || point.y > canvas.clientHeight) continue;
			ids.add(stay.id);
		}
		areaIds = ids;
	}

	function scheduleRecluster() {
		cancelAnimationFrame(clusterFrame);
		clusterFrame = requestAnimationFrame(recluster);
	}

	$effect(() => {
		const map = coetMap;
		if (!map) return;
		recluster();
		updateAreaIds();
		// Re-group while the camera moves so clumps break apart as you zoom
		// instead of all at once when it lands.
		map.map.on('move', scheduleRecluster);
		map.map.on('moveend', scheduleRecluster);
		map.map.on('zoomend', scheduleRecluster);
		map.map.on('moveend', updateAreaIds);
		return () => {
			map.map.off('move', scheduleRecluster);
			map.map.off('moveend', scheduleRecluster);
			map.map.off('zoomend', scheduleRecluster);
			map.map.off('moveend', updateAreaIds);
		};
	});

	$effect(() => {
		const shown = new Set(visible.map((stay) => stay.id));
		const highlighted = new Set([hoveredId, selectedId]);
		const map = coetMap;
		if (!map) return;
		// Search results can hold homes the first load did not: give each one a pin.
		for (const stay of [...stays, ...resultStays]) {
			if (pins[stay.id]) continue;
			const pin = pinFor(stay);
			pins[stay.id] = pin;
			map.addMarker({ ...stay.coords, element: markerHolder(pin), anchor: 'center' });
		}
		for (const [id, pin] of Object.entries(pins)) {
			pin.classList.toggle('hidden', !shown.has(id) || clusteredIds.has(id));
			pin.classList.toggle('active', highlighted.has(id));
		}
	});

	function mapPadding() {
		// Equal insets above and below keep the globe centred, as on the trips page; the sheet slides over it.
		return {
			left: 0,
			top: narrow ? barHeight : 0,
			bottom: narrow ? barHeight : 0
		};
	}

	function globeFitZoom(padding: { left: number; top: number; bottom: number }) {
		const split = !narrow && mapWidth > 0 && mapHeight > 0;
		const width = split ? mapWidth : viewportWidth - padding.left;
		const height = split ? mapHeight : viewportHeight - padding.top - padding.bottom;
		return zoomForVisibleGlobeRadius(
			(Math.min(width, height) * GLOBE_FILL) / 2,
			GLOBE_CAMERA.lat,
			split ? mapHeight : viewportHeight
		);
	}

	function globeCamera() {
		return { ...GLOBE_CAMERA, zoom: globeFitZoom(mapPadding()) };
	}

	$effect(() => {
		const map = coetMap;
		if (!map) return;
		const padding = mapPadding();
		const fitZoom = globeFitZoom(padding);
		map.map.setMinZoom(Math.min(MAP_MIN_ZOOM, fitZoom));
		const current = map.map.getPadding();
		const atGlobe = map.map.getZoom() <= SPIN_MAX_ZOOM;
		const settled =
			current.left === padding.left &&
			current.top === padding.top &&
			current.bottom === padding.bottom &&
			(!atGlobe || Math.abs(map.map.getZoom() - fitZoom) < 0.01);
		if (settled) return;
		map.map.easeTo({
			padding,
			...(atGlobe ? { zoom: fitZoom } : {}),
			duration: TRAY_SLIDE_MS
		});
	});

	function clearFilters() {
		Object.assign(filters, DEFAULT_FILTERS, { amenities: [] });
	}
	function markerHolder(content: HTMLElement) {
		const holder = document.createElement('div');
		holder.className = 'marker-holder';
		holder.append(content);
		return holder;
	}

	function pinFor(stay: Stay, index = 0) {
		const pin = document.createElement('button');
		pin.type = 'button';
		pin.className = 'pin';
		pin.classList.toggle('viewed', viewed.has(stay.id));
		pin.style.setProperty('--pin-i', String(Math.min(index, PIN_STAGGER_MAX)));
		pin.textContent = stay.total === null ? stay.title : formatUsd(nightlyPrice(stay));
		pin.setAttribute('aria-label', `${stay.title}, ${stay.location}`);
		// A finger has no hover: the first tap opens the preview card, the second opens the stay.
		pin.addEventListener('click', (event) => {
			event.stopPropagation();
			const touch = event instanceof PointerEvent && event.pointerType === 'touch';
			if (touch && narrow && cardId !== stay.id) {
				openCard(stay.id);
				return;
			}
			if (touch && !narrow && preview?.id !== stay.id) {
				spin?.hold();
				selectedId = stay.id;
				showPreview(stay.id, pin);
				return;
			}
			openStay(stay.id);
		});
		pin.addEventListener('pointerenter', (event) => {
			if (event.pointerType === 'touch') return;
			spin?.hold();
			showPreview(stay.id, pin);
		});
		pin.addEventListener('pointerleave', (event) => {
			if (event.pointerType === 'touch') return;
			spin?.release();
			scheduleHidePreview();
		});
		return pin;
	}

	function setUpMap(instance: COETMap) {
		instance.map.setPadding(mapPadding());
		spin = spinGlobe(instance.map);
		for (const [index, stay] of stays.entries()) {
			const pin = pinFor(stay, index);
			pins[stay.id] = pin;
			instance.addMarker({ ...stay.coords, element: markerHolder(pin), anchor: 'center' });
		}
		instance.map.on('movestart', () => {
			preview = null;
		});
		instance.map.on('click', (event) => {
			preview = null;
			closeCard();
			selectedId = null;
			hoveredId = null;
			// A click on the globe dives into that area, deep enough to pull the homes apart.
			if (
				event.originalEvent.target === instance.map.getCanvas() &&
				instance.map.getZoom() <= SPIN_MAX_ZOOM
			) {
				const around = { lat: event.lngLat.lat, lon: event.lngLat.lng };
				if (zoomIntoHomesNear(instance, around, GLOBE_CLICK_KM)) return;
				instance.fly(
					{ ...around, zoom: GLOBE_CLICK_FALLBACK_ZOOM, bearing: 0, pitch: 0 },
					{ duration: RECENTER_SECONDS, altitudeStyle: 'overviewFirst' }
				);
				return;
			}
			spin?.release();
		});
		coetMap = instance;
		tilt.attach(instance);
	}

	onMount(() => {
		return () => {
			clearTimeout(previewTimer);
			cancelAnimationFrame(clusterFrame);
			clearClusterMarkers();
			spin?.stop();
		};
	});

	const userLocation = new UserLocation();
	const locating = $derived(userLocation.status === 'locating');
	let centeredOnUser = $state(false);
	let locateShake = $state(false);
	let userDot: HTMLElement | undefined;
	let userMarker: ReturnType<COETMap['addMarker']> | undefined;
	let dotAt: LatLon | null = null;
	let dotFix: Fix | null = null;
	let glideFrame = 0;

	onMount(() => {
		const detach = userLocation.attach();
		return () => {
			detach();
			removeUserDot();
		};
	});

	function userDotElement() {
		const dot = document.createElement('div');
		dot.className = 'user-dot';
		dot.setAttribute('role', 'img');
		dot.setAttribute('aria-label', 'Your location');
		dot.innerHTML =
			'<span class="accuracy"></span><span class="pulse"></span><span class="core"></span>';
		return dot;
	}

	// The accuracy ring is metres on the ground, so its size in pixels follows the zoom.
	function drawAccuracy() {
		const map = coetMap;
		if (!map || !userDot || !dotFix) return;
		const pixels = accuracyPixels(dotFix.accuracy, dotFix.lat, map.map.getZoom());
		// Ease the ring when a sharper fix shrinks it, but track the zoom without lag.
		userDot.classList.toggle('settling', !map.map.isMoving());
		userDot.style.setProperty('--accuracy', `${Math.min(pixels, MAX_ACCURACY_PX).toFixed(1)}px`);
	}

	function glideDot(to: Fix) {
		cancelAnimationFrame(glideFrame);
		const marker = userMarker;
		const from = dotAt;
		if (!marker || !from) return;
		const started = performance.now();
		const step = (now: number) => {
			const eased = easeOutCubic(Math.min(1, (now - started) / GLIDE_MS));
			dotAt = {
				lat: from.lat + (to.lat - from.lat) * eased,
				lon: from.lon + (to.lon - from.lon) * eased
			};
			marker.move(dotAt);
			if (eased < 1) glideFrame = requestAnimationFrame(step);
		};
		glideFrame = requestAnimationFrame(step);
	}

	function showUserDot(map: COETMap, fix: Fix) {
		const glide = glideStart(dotFix, fix) && !prefersReducedMotion();
		dotFix = fix;
		if (!userMarker) {
			userDot = userDotElement();
			userMarker = map.addMarker({
				lat: fix.lat,
				lon: fix.lon,
				element: userDot,
				anchor: 'center'
			});
			dotAt = { lat: fix.lat, lon: fix.lon };
		} else if (glide) {
			glideDot(fix);
		} else {
			cancelAnimationFrame(glideFrame);
			dotAt = { lat: fix.lat, lon: fix.lon };
			userMarker.move(dotAt);
		}
		drawAccuracy();
	}

	function removeUserDot() {
		cancelAnimationFrame(glideFrame);
		userMarker?.remove();
		userMarker = undefined;
		userDot = undefined;
		dotAt = null;
		dotFix = null;
		centeredOnUser = false;
	}

	$effect(() => {
		const map = coetMap;
		const fix = userLocation.fix;
		if (!map) return;
		untrack(() => {
			if (fix) showUserDot(map, fix);
			else removeUserDot();
		});
	});

	$effect(() => {
		const map = coetMap;
		if (!map) return;
		const onMoveStart = (event: { originalEvent?: unknown }) => {
			if (event.originalEvent) centeredOnUser = false;
		};
		map.map.on('zoom', drawAccuracy);
		map.map.on('movestart', onMoveStart);
		return () => {
			map.map.off('zoom', drawAccuracy);
			map.map.off('movestart', onMoveStart);
		};
	});

	const tilt = new MapTilt();

	function flyToPlace(map: COETMap, place: FoundPlace) {
		const fitted = place.bounds
			? map.map.cameraForBounds(
					[
						[place.bounds[0], place.bounds[1]],
						[place.bounds[2], place.bounds[3]]
					],
					{ padding: PLACE_PADDING }
				)
			: undefined;
		const center = fitted?.center;
		const [lon, lat] = !center
			? [place.lon, place.lat]
			: Array.isArray(center)
				? center
				: 'lng' in center
					? [center.lng, center.lat]
					: [center.lon, center.lat];
		const camera = {
			lat,
			lon,
			zoom: Math.min(fitted?.zoom ?? CITY_ZOOM, CITY_ZOOM),
			bearing: 0,
			pitch: 0
		};
		map.map.setPadding(mapPadding());
		map.fly(camera, { duration: RECENTER_SECONDS, altitudeStyle: 'overviewFirst' });
	}

	$effect(() => {
		const map = coetMap;
		const query = rawWhere;
		placeFound = false;
		if (!map || !query) return;
		const region = macroRegion;
		if (region) {
			const framed = placeAround(staysInMacroRegion(stays, region));
			if (framed) {
				untrack(() => {
					flyToPlace(map, framed);
				});
			}
			return;
		}
		if (serverSearch) return;
		const lookup = new AbortController();
		const destination = destinationNamed(query);
		const found = destination ? Promise.resolve(destination) : findPlace(query, lookup.signal);
		found
			.then((place) => {
				if (!place || lookup.signal.aborted) return;
				placeFound = true;
				flyToPlace(map, place);
			})
			.catch(() => {
				placeFound = false;
			});
		return () => {
			lookup.abort();
		};
	});

	// Back from a stay keeps the map where the guest left it.
	const restoredCamera = untrack(() => {
		const [lat, lon, zoom] = (page.url.searchParams.get('map') ?? '').split(',').map(Number);
		return [lat, lon, zoom].every((value) => Number.isFinite(value))
			? { lat: lat ?? 0, lon: lon ?? 0, zoom: zoom ?? MAP_MIN_ZOOM, bearing: 0, pitch: 0 }
			: null;
	});
	let framedFor = '';
	let skipFirstFrame = restoredCamera !== null;
	let skipFirstFilterFrame = restoredCamera !== null;
	let movedByUser = $state(false);
	const CAMERA_WRITE_MS = 500;
	let cameraTimer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		const map = coetMap;
		const found = result;
		if (!map || !found || areaBox || !searchActive) return;
		const destination = found.destination;
		const key = `${destination?.id ?? ''}|${found.listings.length}`;
		if (key === framedFor) return;
		framedFor = key;
		if (skipFirstFrame) {
			skipFirstFrame = false;
			return;
		}
		const points = resultStays.map((stay) => stay.coords);
		const box = destination?.bounds;
		const west = Math.min(...points.map((point) => point.lon), box?.west ?? Infinity);
		const east = Math.max(...points.map((point) => point.lon), box?.east ?? -Infinity);
		const south = Math.min(...points.map((point) => point.lat), box?.south ?? Infinity);
		const north = Math.max(...points.map((point) => point.lat), box?.north ?? -Infinity);
		if (![west, east, south, north].every(Number.isFinite)) return;
		untrack(() => {
			flyToPlace(map, {
				lat: (south + north) / 2,
				lon: (west + east) / 2,
				bounds: [west, south, east, north]
			});
		});
	});

	$effect(() => {
		const map = coetMap;
		if (!map) return;
		const onMoveEnd = (event: { originalEvent?: unknown }) => {
			if (!event.originalEvent) return;
			movedByUser = true;
			clearTimeout(cameraTimer);
			cameraTimer = setTimeout(() => {
				const center = map.map.getCenter();
				const camera = [center.lat, center.lng, map.map.getZoom()]
					.map((value) => value.toFixed(4))
					.join(',');
				void goto(
					withParams((params) => {
						params.set('map', camera);
					}),
					{ state: page.state, shallow: true, replace: true }
				);
			}, CAMERA_WRITE_MS);
		};
		map.map.on('moveend', onMoveEnd);
		return () => {
			clearTimeout(cameraTimer);
			map.map.off('moveend', onMoveEnd);
		};
	});

	$effect(() => {
		const map = coetMap;
		if (!map) return;
		for (const stay of resultStays) {
			if (pins[stay.id]) continue;
			const pin = pinFor(stay);
			pins[stay.id] = pin;
			map.addMarker({ ...stay.coords, element: markerHolder(pin), anchor: 'center' });
		}
	});

	// Filters that are already on narrow the homes down: zoom to the ones nearby.
	const filterSignature = $derived(JSON.stringify(filters));
	let framedFilters = '';
	$effect(() => {
		const map = coetMap;
		const signature = filterSignature;
		if (!map || signature === framedFilters) return;
		untrack(() => {
			framedFilters = signature;
			if (skipFirstFilterFrame) {
				skipFirstFilterFrame = false;
				return;
			}
			if (activeFilterCount === 0 || searchActive || areaBox || movedByUser) return;
			const reference = userLocation.fix ?? {
				lat: map.map.getCenter().lat,
				lon: map.map.getCenter().lng
			};
			zoomIntoHomesNear(map, reference, Infinity);
		});
	});

	// The camera aims at the middle of the map the guest can see, not under the list sheet.
	function visibleCenterOffset(map: COETMap): [number, number] {
		if (!narrow) return [0, 0];
		const height = map.map.getCanvas().clientHeight;
		const middle = (barHeight + Math.min(trayTop, height)) / 2;
		return [0, middle - height / 2];
	}

	function flyToUser(map: COETMap, fix: Fix) {
		const canvas = map.map.getCanvas();
		const zoom = locateZoom(
			fix.accuracy,
			fix.lat,
			Math.min(canvas.clientWidth, canvas.clientHeight)
		);
		const here = map.map.getCenter();
		const far = distanceKm({ lat: here.lat, lon: here.lng }, fix) > LOCATE_FAR_KM;
		centeredOnUser = true;
		const target = { center: [fix.lon, fix.lat] as [number, number], zoom, bearing: 0, pitch: 0 };
		if (prefersReducedMotion()) {
			map.cancelFlight();
			map.map.jumpTo({ ...target, offset: visibleCenterOffset(map) });
			return;
		}
		map.cancelFlight();
		const offset = visibleCenterOffset(map);
		if (far) {
			// A long way off: rise over the map and dive in, as a place search does.
			map.map.flyTo({ ...target, offset, duration: LOCATE_FLY_SECONDS * 1000, essential: true });
		} else {
			map.map.easeTo({
				...target,
				offset,
				duration: LOCATE_HOP_MS,
				easing: easeOutCubic,
				essential: true
			});
		}
	}

	async function recenter() {
		const fix = await userLocation.locate();
		const map = coetMap;
		if (!map) return;
		if (fix) {
			flyToUser(map, fix);
			return;
		}
		const status = userLocation.status;
		if (status === 'denied' || status === 'timeout' || status === 'unavailable') {
			showToast(failureMessage(status));
		}
		centeredOnUser = false;
		locateShake = true;
		window.setTimeout(() => {
			locateShake = false;
		}, SHAKE_MS);
		map.fly(globeCamera(), { duration: RECENTER_SECONDS, altitudeStyle: 'overviewFirst' });
	}
</script>

{#snippet stayCard(stay: Stay)}
	<ListingCard
		photoDots
		href="/stays/{stay.id}"
		title={stay.title}
		imageUrl={stay.cardPhotos[0]}
		images={stay.cardPhotos.slice(0, MAX_CARD_PHOTOS)}
		meta={stay.meta}
		rating={stay.rating}
		reviewCount={stay.reviewCount}
		isNew={isNewListing(stay)}
		price={stay.total === null ? undefined : formatUsd(nightlyPrice(stay))}
		was={stay.totalWas === null ? undefined : formatUsd(nightlyWas(stay))}
		priceUnit="night"
		saving={savingLabel(stay) || undefined}
		discount={discountLabel(Math.max(savingPercent(stay), guestDiscountPercent(stay.id)))}
		badge={stayBadge(stay)}
		favorite={isSaved(stay.id)}
		onfavoritetoggle={(celebrate: () => void) => {
			void toggleSavedStay(stay.id, { onsaved: celebrate, image: stay.cardPhotos[0] });
		}}
	/>
{/snippet}

<svelte:head>
	<title>Map · Better Guests</title>
</svelte:head>

<svelte:window
	onkeydown={onWindowKeydown}
	bind:innerHeight={liveHeight}
	bind:innerWidth={viewportWidth}
	onpointermove={onTrayPointerMove}
	onpointerup={onTrayPointerUp}
	onpointercancel={onTrayPointerUp}
/>

<div
	class="page map-page"
	class:tray-closed={!trayOpen}
	class:card-open={cardStay !== undefined}
	style:--tray-ms="{snapMs}ms"
	style:--card-height="{cardHeight}px"
	style:--tray-width="{TRAY_WIDTH}px"
	style:--split-gap="{SPLIT_GAP}px"
	style:--split-top="{SPLIT_PAGE_TOP}px"
	style:--tray-desktop-top="{TRAY_DESKTOP_TOP}px"
	style:--site-bar-height="{barHeight}px"
>
	<div class="map" bind:clientWidth={mapWidth} bind:clientHeight={mapHeight}>
		<BaseMap
			camera={restoredCamera ?? globeCamera()}
			zoomRange={[Math.min(MAP_MIN_ZOOM, globeFitZoom(mapPadding())), MAP_MAX_ZOOM]}
			label="Map of stays"
			bind:failed={mapFailed}
			onready={setUpMap}
		/>
	</div>
	{#if !resultsReady}
		<div class="map-skeleton" aria-hidden="true"></div>
	{/if}

	<SiteBarSlot
		{search}
		placement="fixed"
		tucked={barTucked}
		mobileQuery={NARROW_QUERY}
		onsearch={onSearchSubmit}
		onclear={onSearchClear}
		onfilters={openFilters}
		filterCount={activeFilterCount}
		detailed={phone.current}
		raised={phoneList}
	/>

	{#if movedByUser && searchActive && !mapFailed}
		<button
			type="button"
			class="search-area"
			onclick={searchThisArea}
			transition:fly={{ y: -8, duration: motionMs(200), easing: cubicOut }}
		>
			<Icon name="search" size={16} />
			Search this area
		</button>
	{/if}

	<div class="controls">
		<div class="bar-actions">
			{#if tilt.offered}
				<Button variant="secondary" size="sm" onclick={tilt.toggle} aria-pressed={tilt.tilted}>
					{tilt.tilted ? '2D' : '3D'}
				</Button>
			{/if}
		</div>
		{#if tilt.offered}
			<button
				type="button"
				class="round"
				aria-label={tilt.tilted ? 'Switch to 2D' : 'Switch to 3D'}
				aria-pressed={tilt.tilted}
				onclick={tilt.toggle}
			>
				<Icon name="cube" size={18} />
			</button>
		{/if}
		{#if !mapFailed}
			<button
				type="button"
				class="round recenter"
				class:locating
				class:located={userLocation.fix !== null}
				class:centered={centeredOnUser}
				class:shake={locateShake}
				aria-label={locating
					? 'Finding your location'
					: userLocation.fix
						? 'Go to my location'
						: 'Show my location'}
				aria-busy={locating}
				onclick={recenter}
			>
				<Icon name="locate" size={18} />
				{#if locating}<span class="locating-ring" aria-hidden="true"></span>{/if}
			</button>
		{/if}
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
		class:open={trayOpen || narrow}
		class:peek={peeking}
		class:full={trayStage === 'full'}
		class:tucked={barTucked}
		ondragstart={(event) => {
			event.preventDefault();
		}}
		class:dragging={dragTop !== null}
		onpointerdown={onTrayPointerDown}
		bind:this={trayEl}
		class:phone-list={phoneList && dragTop === null}
		style:--tray-top="{trayTop}px"
		style:--tray-full-top="{stageTops.full}px"
		style:--tray-offset="{Math.max(0, trayTop - stageTops.full)}px"
		aria-label="Stays"
		inert={(!trayOpen && !narrow) || cardStay !== undefined}
		style:--peek-height="{PEEK_HEIGHT}px"
	>
		<div class="tray-head">
			<span class="grab" aria-hidden="true"></span>
			<span class="tray-title" aria-live="polite">
				{#key staysLabel}<span class="swap">{staysLabel}</span>{/key}
			</span>
			<span class="tray-count" aria-live="polite">
				{#key trayHeading}<span class="swap">{trayHeading}</span>{/key}
			</span>
			{#if peeking}
				<button
					type="button"
					class="peek-open"
					aria-label="Show {staysLabel}"
					onclick={() => {
						setStage('half');
					}}
				></button>
			{/if}
			<span class="progress" class:on={searching} aria-hidden="true"></span>
		</div>
		<ul
			class:stale={searching && !!result}
			class="results"
			{@attach holdListForPull}
			bind:this={resultsEl}
			onclickcapture={noteViewed}
			onscroll={onResultsScroll}
			aria-busy={!resultsReady}
			inert={peeking}
		>
			{#if searchFailed}
				<li class="map-failed">
					<Banner tone="error" title="Search did not load"
						>Check your connection and try again.</Banner
					>
					<Button
						variant="secondary"
						size="sm"
						onclick={() => {
							retryTick += 1;
						}}>Try again</Button
					>
				</li>
			{/if}
			{#if mapFailed}
				<li class="map-failed">
					<Banner tone="error">The map did not load</Banner>
					<Button variant="secondary" size="sm" onclick={reloadPage}>Try again</Button>
				</li>
			{/if}
			{#if !resultsReady || (searching && !result)}
				{#each SKELETON_CARDS as n (n)}
					<li aria-hidden="true">
						<ListingCardSkeleton />
					</li>
				{/each}
			{/if}
			{#each resultsReady && !(searching && !result) ? shownResults : [] as stay, index (stay.id)}
				<li
					id="stay-{stay.id}"
					class="result"
					style:--i={index % RESULTS_PAGE_SIZE}
					class:selected={stay.id === selectedId}
					onpointerenter={() => (hoveredId = stay.id)}
					onpointerleave={() => (hoveredId = null)}
					onfocusin={() => (hoveredId = stay.id)}
					onfocusout={() => (hoveredId = null)}
				>
					{@render stayCard(stay)}
				</li>
			{/each}
			{#if resultsReady && hasMoreResults}
				<li class="more-sentinel" bind:this={moreSentinel} aria-hidden="true"></li>
			{/if}
			{#if resultsReady && !searching && !searchFailed && listed.length === 0}
				<li class="empty">
					<StateScreen
						fill={false}
						title={empty.title}
						message={empty.message}
						actionLabel={empty.action ? EMPTY_ACTION_LABELS[empty.action] : undefined}
						onaction={runEmptyAction}
					/>
					{#if result?.suggestions.length}
						<ul class="did-you-mean" aria-label="Places with stays">
							{#each result.suggestions as suggestion (suggestion.id)}
								<li>
									<a href={resolve(`/map?where=${encodeURIComponent(suggestion.name)}`)}>
										{suggestion.label || suggestion.name}
										<span>{suggestion.listings} {suggestion.listings === 1 ? 'stay' : 'stays'}</span
										>
									</a>
								</li>
							{/each}
						</ul>
					{/if}
				</li>
			{/if}
		</ul>
	</aside>

	{#if phoneList}
		<button
			type="button"
			class="map-pill"
			onclick={() => {
				setStage('half');
			}}
			transition:fly={{ y: 24, duration: motionMs(260), easing: cubicOut }}
		>
			Map
			<Icon name="map" size={18} />
		</button>
	{/if}

	<StayFiltersOverlay bind:open={filtersOpen} {filters} {stays} count={visible.length} />

	{#if preview && previewStay}
		<div
			class="preview"
			role="presentation"
			class:below={preview.below}
			style:left="{preview.left}px"
			style:top="{preview.top}px"
			style:width="{PREVIEW_WIDTH}px"
			in:previewIn
			out:fade={{ duration: motionMs(PREVIEW_EXIT_MS) }}
			onclickcapture={noteViewed}
			onpointerenter={keepPreview}
			onpointerleave={scheduleHidePreview}
		>
			{@render stayCard(previewStay)}
		</div>
	{/if}

	{#if cardStay}
		<PinCard
			label="{cardStay.title}, {cardStay.location}"
			bind:height={cardHeight}
			onclose={closeCard}
		>
			{#key cardStay.id}
				<div
					class="docked"
					role="presentation"
					in:fade={{ duration: motionMs(160) }}
					onclickcapture={noteViewed}
				>
					{@render stayCard(cardStay)}
				</div>
			{/key}
		</PinCard>
	{/if}

	{#if stays.length === 0}
		<div class="no-stays">
			{#if data.failed}
				<ProblemScreen onretry={refreshAll} />
			{:else}
				<StateScreen
					title="No stays yet"
					actionLabel="Check again"
					onaction={() => {
						void refreshAll();
					}}
					href={resolve('/onboarding/step-1-join')}
					hrefLabel="List your place"
				/>
			{/if}
		</div>
	{/if}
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
	/* No grey flash on tap and no double-tap-to-zoom delay: this should feel like an app. */
	.page :global(button),
	.page :global(a) {
		-webkit-tap-highlight-color: transparent;
		touch-action: manipulation;
	}
	:global(html:has(.map-page)) {
		overscroll-behavior: none;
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
	.controls {
		position: absolute;
		top: calc(var(--site-bar-height) + 12px);
		right: var(--bg-page-x);
		left: var(--bg-page-x);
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
	.controls {
		gap: 8px;
		align-items: center;
	}
	.round {
		position: relative;
		display: none;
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
		transition:
			scale var(--motion-press) var(--ease-out),
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.round:active {
		scale: 0.92;
	}
	.round.recenter {
		display: flex;
	}
	.round.recenter.located {
		color: var(--bg-trust);
	}
	.round.recenter :global(svg circle) {
		transition: fill var(--bg-hover-time) var(--ease-out);
	}
	.round.recenter.centered :global(svg circle) {
		fill: currentColor;
	}
	.round.recenter.locating :global(svg) {
		opacity: 0.4;
	}
	.round.shake {
		animation: bg-code-shake-a var(--motion-shake) linear;
	}
	.locating-ring {
		position: absolute;
		inset: 0;
		border: 2px solid transparent;
		border-top-color: var(--bg-trust);
		border-radius: 50%;
		animation: locate-spin 800ms linear infinite;
		pointer-events: none;
	}
	@keyframes locate-spin {
		to {
			rotate: 360deg;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.locating-ring {
			animation-duration: 2400ms;
		}
	}
	.round:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	.tray {
		position: fixed;
		top: var(--tray-top, 50dvh);
		bottom: 0;
		left: var(--bg-page-x);
		z-index: 3;
		display: flex;
		flex-direction: column;
		width: min(var(--tray-width), calc(100% - 2 * var(--bg-page-x)));
		border-radius: 28px 28px 0 0;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		translate: 0 100%;
		visibility: hidden;
		transition:
			translate var(--tray-ms, 320ms) var(--bg-card-ease),
			top var(--tray-ms, 320ms) var(--bg-card-ease),
			visibility 0s linear 320ms;
	}
	.tray.open {
		translate: none;
		visibility: visible;
		transition:
			translate var(--tray-ms, 320ms) var(--bg-card-ease),
			top var(--tray-ms, 320ms) var(--bg-card-ease),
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
		.page .tray {
			left: 0;
			width: 100%;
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
	.tray-head {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 34px 20px 14px;
		cursor: grab;
		touch-action: none;
	}
	.tray.dragging .tray-head {
		cursor: grabbing;
	}
	.grab {
		position: absolute;
		top: 12px;
		left: 50%;
		width: 40px;
		height: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-clear);
		translate: -50% 0;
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
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
		translate: -50% -50%;
	}
	.tray-title {
		font-size: 28px;
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1;
	}
	.tray-title {
		display: none;
	}
	.results {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(clamp(136px, 38vw, 180px), 1fr));
		align-content: start;
		gap: 12px;
		margin: 0;
		padding: 8px 10px calc(64px + env(safe-area-inset-bottom));
		overflow-y: auto;
		list-style: none;
		scrollbar-width: thin;
		scrollbar-color: var(--bg-clear) transparent;
	}
	@media (prefers-reduced-motion: no-preference) {
		.result {
			animation: result-in 520ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
			animation-delay: calc(var(--i, 0) * 45ms);
		}
	}
	@keyframes result-in {
		from {
			opacity: 0;
			translate: 0 18px;
			transform: scale(0.97);
		}
	}
	.more-sentinel {
		grid-column: 1 / -1;
		height: 1px;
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
		.tray {
			top: var(--tray-desktop-top);
		}
		.tray.open.full {
			left: var(--bg-page-x);
			width: min(var(--tray-width), calc(100% - 2 * var(--bg-page-x)));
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
		translate: -50% 0;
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
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.2;
		text-overflow: ellipsis;
		white-space: nowrap;
		translate: -50% -50%;
	}
	.tray-title {
		font-size: 28px;
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1;
	}
	.tray-title {
		display: none;
	}
	.results {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(clamp(136px, 38vw, 180px), 1fr));
		align-content: start;
		gap: 12px;
		margin: 0;
		padding: 8px 10px calc(64px + env(safe-area-inset-bottom));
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
		.tray {
			top: var(--tray-desktop-top);
		}
		.tray.open.full {
			left: var(--bg-page-x);
			width: min(var(--tray-width), calc(100% - 2 * var(--bg-page-x)));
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
		.tray .results {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 20px 8px;
			padding-inline: 0;
			scrollbar-width: none;
		}
		.tray .results::-webkit-scrollbar {
			display: none;
		}
		.tray .results :global(.bg-listing-card .media),
		.tray .results :global(.bg-stay-media) {
			aspect-ratio: 4 / 3;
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
			display: flex;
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
	.results :global(.bg-listing-card .media),
	.results :global(.bg-stay-media) {
		aspect-ratio: 16 / 9;
	}
	.preview :global(.bg-listing-card .media) {
		aspect-ratio: 16 / 9;
	}
	.results :global(.bg-listing-card .rating),
	.results :global(.bg-listing-card .meta),
	.results :global(.bg-listing-card .price),
	.results :global(.bg-listing-card .saving),
	.preview :global(.bg-listing-card .rating),
	.preview :global(.bg-listing-card .meta),
	.preview :global(.bg-listing-card .price),
	.preview :global(.bg-listing-card .saving) {
		font-size: 14px;
	}
	.results :global(.bg-listing-card .favorite) {
		top: 8px;
		right: 8px;
	}
	.results :global(.bg-listing-card .media .chip) {
		top: 8px;
		left: 8px;
		max-width: calc(100% - 52px);
	}
	@media (max-width: 899px) {
		.page .tray .results {
			grid-template-columns: minmax(0, 1fr);
			gap: 20px;
		}
		.page .tray:not(.full) .results {
			overflow-y: hidden;
			touch-action: pan-x;
		}
		.page:has(.tray.full) .controls {
			visibility: hidden;
		}
		.page .tray.tucked {
			border-radius: 0;
		}
		.page .tray.tucked .tray-head {
			padding-top: calc(22px + env(safe-area-inset-top));
		}
	}
	.map-pill {
		position: fixed;
		bottom: calc(24px + env(safe-area-inset-bottom));
		left: 50%;
		z-index: 6;
		display: flex;
		align-items: center;
		gap: 10px;
		height: 48px;
		padding: 0 22px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ink);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-ground);
		font: inherit;
		font-size: 15px;
		font-weight: 600;
		cursor: pointer;
		translate: -50% 0;
		transition: scale var(--motion-press) var(--ease-out);
	}
	.map-pill:active {
		scale: 0.95;
	}
	.map-pill:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	@media (max-width: 720px) {
		.controls .filter-icon {
			display: none;
		}
		.page .tray.phone-list {
			border-radius: 0;
			box-shadow: none;
		}
		.page .tray.phone-list .tray-head {
			display: none;
		}
		.page .tray.phone-list .results {
			padding-top: 16px;
			padding-bottom: calc(96px + env(safe-area-inset-bottom));
		}
	}
	@media (max-width: 599px) {
		.page .tray .results {
			padding-inline: 10px;
		}
		.page .result :global(.bg-listing-card) {
			gap: 12px;
			padding: 8px 8px 16px;
			border-radius: 28px;
			background: var(--bg-card);
			box-shadow: var(--bg-shadow-lift);
		}
		.page .result :global(.bg-listing-card .body) {
			gap: 2px;
			padding: 0 12px;
			line-height: 24px;
		}
		.page .result :global(.bg-listing-card .title),
		.page .result :global(.bg-listing-card .rating) {
			font-size: 18px;
			line-height: 24px;
		}
		.page .result :global(.bg-listing-card .meta),
		.page .result :global(.bg-listing-card .price) {
			font-size: 17px;
			line-height: 24px;
		}
		.page .result :global(.bg-listing-card .saving) {
			font-size: 14px;
		}
		.page .result :global(.bg-listing-card .price) {
			margin-top: 6px;
		}
		.page .result :global(.bg-listing-card .media),
		.page .result :global(.bg-listing-card .link::after) {
			border-radius: 20px;
		}
		.page .result :global(.bg-listing-card .media) {
			aspect-ratio: 4 / 3;
		}
		.results :global(.bg-listing-card .favorite) {
			top: 18px;
			right: 18px;
		}
		.results :global(.bg-listing-card .media .chip) {
			top: 12px;
			left: 12px;
		}
	}
	.swap {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		animation: swap-in 200ms var(--ease-out) backwards;
	}
	@keyframes swap-in {
		from {
			opacity: 0;
			translate: 0 6px;
		}
	}
	.progress {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		height: 2px;
		overflow: hidden;
		opacity: 0;
		pointer-events: none;
		transition: opacity 160ms var(--ease-out);
	}
	.progress.on {
		opacity: 1;
	}
	.progress.on::after {
		content: '';
		position: absolute;
		inset: 0 auto 0 0;
		width: 40%;
		border-radius: 1px;
		background: var(--bg-ink);
		animation: progress-slide 1.1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
	}
	@keyframes progress-slide {
		from {
			translate: -100% 0;
		}
		to {
			translate: 250% 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.swap {
			animation: none;
		}
		.progress.on::after {
			width: 100%;
			opacity: 0.4;
			animation: none;
		}
	}
	.docked :global(.bg-listing-card .media) {
		aspect-ratio: 2 / 1;
	}
	.docked :global(.bg-listing-card .media),
	.docked :global(.bg-listing-card .link::after) {
		border-radius: 20px;
	}
	.docked :global(.bg-listing-card .body) {
		padding: 0 8px 4px;
	}
	.docked :global(.bg-listing-card .rating),
	.docked :global(.bg-listing-card .meta),
	.docked :global(.bg-listing-card .price),
	.docked :global(.bg-listing-card .saving) {
		font-size: 14px;
	}
	.peek-open {
		position: absolute;
		inset: 0;
		border: 0;
		border-radius: var(--bg-radius-card) var(--bg-radius-card) 0 0;
		background: none;
		cursor: pointer;
	}
	.peek-open:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -4px;
	}
	@media (max-width: 899px) {
		.page.tray-closed :global(.maplibregl-ctrl-bottom-right) {
			bottom: calc(84px + env(safe-area-inset-bottom) + 4px);
		}
		.page .tray.peek:not(.dragging) {
			top: calc(100dvh - var(--peek-height) - env(safe-area-inset-bottom));
		}
		.page .tray.peek .tray-head {
			flex: 0 0 auto;
			box-sizing: border-box;
			height: var(--peek-height);
		}
		.page .tray.peek:not(.dragging) .results {
			visibility: hidden;
		}
	}
	@media (max-width: 899px) {
		.page .tray.open {
			top: var(--tray-full-top);
			translate: 0 var(--tray-offset);
			transition:
				translate var(--tray-ms, 320ms) var(--bg-card-ease),
				top var(--tray-ms, 320ms) var(--bg-card-ease);
		}
		.page .tray.open.peek:not(.dragging) {
			top: var(--tray-full-top);
			translate: 0 calc(var(--tray-offset) - env(safe-area-inset-bottom));
		}
		.page .tray.open.dragging {
			transition: none;
			will-change: translate;
		}
		.page.card-open .tray.open.peek:not(.dragging) {
			translate: 0 calc(var(--tray-offset) + 100%);
		}
		.page.card-open :global(.maplibregl-ctrl-bottom-right) {
			bottom: calc(var(--card-height, 0px) + 12px + env(safe-area-inset-bottom) + 8px);
			transition: bottom 300ms var(--ease-out);
		}
	}
	@media (max-width: 899px) and (prefers-reduced-motion: reduce) {
		.page .tray.open {
			transition: none;
		}
	}
	.search-area {
		position: fixed;
		top: calc(var(--site-bar-height) + 12px);
		left: 50%;
		z-index: 6;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 40px;
		padding: 0 18px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		transform: translateX(-50%);
		cursor: pointer;
		transition:
			scale var(--motion-press) var(--ease-out),
			background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.search-area:hover {
		background: var(--bg-sunken);
	}
	.search-area:active {
		scale: 0.95;
	}
	.search-area:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.results.stale {
		opacity: 0.6;
		transition: opacity 160ms ease-out;
	}
	.did-you-mean {
		display: grid;
		gap: 8px;
		margin: 16px 0 0;
		padding: 0;
		list-style: none;
	}
	.did-you-mean a {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 12px 16px;
		border-radius: var(--bg-radius-field, 16px);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		text-decoration: none;
	}
	.did-you-mean span {
		color: var(--bg-ink-2);
	}
	.map-failed {
		grid-column: 1 / -1;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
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

	.preview {
		position: fixed;
		z-index: 30;
	}
	.preview {
		box-sizing: border-box;
		padding: 8px;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		transform-origin: 50% 100%;
	}
	.preview :global(.bg-listing-card .body) {
		padding: 0 8px 8px;
	}
	.preview :global(.bg-listing-card .media),
	.preview :global(.bg-listing-card .link::after) {
		border-radius: 8px;
	}
	.preview.below {
		transform-origin: 50% 0;
	}
	.preview:not(.below) {
		translate: 0 -100%;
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
		-webkit-tap-highlight-color: transparent;
		touch-action: manipulation;
		/* Pins rise into place, nearest the top of the list first. */
		animation: pin-in 280ms var(--ease-out) calc(var(--pin-i, 0) * 24ms) backwards;
		transition:
			scale 180ms var(--ease-out),
			opacity 180ms var(--ease-out),
			visibility 0s,
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease),
			box-shadow var(--bg-hover-time) var(--bg-hover-ease);
	}
	@keyframes pin-in {
		from {
			opacity: 0;
			transform: translateY(8px) scale(0.7);
		}
	}
	:global(.pin.hidden) {
		visibility: hidden;
		opacity: 0;
		scale: 0.6;
		pointer-events: none;
		transition:
			scale 160ms var(--ease-in),
			opacity 160ms var(--ease-in),
			visibility 0s 160ms;
	}
	/* A home already opened this visit fades back, like Airbnb's greyed pins. */
	:global(.pin.viewed) {
		background: color-mix(in srgb, var(--bg-primary) 58%, var(--bg-card));
	}
	:global(.pin:hover),
	:global(.pin.active) {
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow:
			0 0 0 2px var(--bg-primary),
			var(--bg-shadow-raised);
		scale: 1.08;
	}
	:global(.pin:active) {
		scale: 0.94;
		transition-duration: var(--motion-press);
	}
	/* Each marker is its own layer: lift the whole marker, not just the pin inside it. */
	:global(.marker-holder:has(> .pin:hover)),
	:global(.marker-holder:has(> .pin.active)) {
		z-index: 3;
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
		-webkit-tap-highlight-color: transparent;
		touch-action: manipulation;
		transition:
			scale 200ms var(--ease-out),
			opacity 200ms var(--ease-out),
			visibility 0s;
	}
	:global(.cluster.entering),
	:global(.cluster.leaving) {
		visibility: hidden;
		opacity: 0;
		scale: 0.6;
		pointer-events: none;
		transition:
			scale 200ms var(--ease-in),
			opacity 200ms var(--ease-in),
			visibility 0s 200ms;
	}
	:global(.cluster.entering) {
		transition: none;
	}
	:global(.cluster:hover) {
		scale: 1.06;
	}
	:global(.cluster:active) {
		scale: 0.94;
		transition-duration: var(--motion-press);
	}
	@media (prefers-reduced-motion: reduce) {
		:global(.pin),
		:global(.cluster) {
			animation: none;
			transition: none;
		}
	}
	:global(.user-dot) {
		position: relative;
		width: 22px;
		height: 22px;
		pointer-events: none;
	}
	:global(.user-dot .core) {
		position: absolute;
		inset: 0;
		border: 3px solid #fff;
		border-radius: 50%;
		background: var(--bg-trust);
		box-shadow: 0 1px 6px rgba(0, 0, 0, 0.35);
		animation: dot-in 320ms var(--ease-out) backwards;
	}
	:global(.user-dot .pulse) {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background: var(--bg-trust);
		opacity: 0;
		animation: dot-pulse 2.4s var(--ease-out) 600ms infinite;
	}
	:global(.user-dot .accuracy) {
		position: absolute;
		top: 50%;
		left: 50%;
		width: var(--accuracy, 0px);
		height: var(--accuracy, 0px);
		border: 1px solid color-mix(in srgb, var(--bg-trust) 35%, transparent);
		border-radius: 50%;
		background: color-mix(in srgb, var(--bg-trust) 14%, transparent);
		translate: -50% -50%;
		animation: accuracy-in 500ms var(--ease-out) backwards;
	}
	:global(.user-dot.settling .accuracy) {
		transition:
			width 400ms var(--ease-out),
			height 400ms var(--ease-out);
	}
	@keyframes dot-in {
		from {
			scale: 0;
		}
	}
	@keyframes dot-pulse {
		0% {
			scale: 1;
			opacity: 0.45;
		}
		70%,
		100% {
			scale: 2.8;
			opacity: 0;
		}
	}
	@keyframes accuracy-in {
		from {
			opacity: 0;
			scale: 0.6;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		:global(.user-dot .core),
		:global(.user-dot .accuracy) {
			animation: none;
		}
		:global(.user-dot .pulse) {
			display: none;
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
	@media (min-width: 900px) {
		.page {
			background: var(--bg-ground);
		}
		.map,
		.map-skeleton {
			inset: var(--tray-desktop-top) var(--bg-page-x) var(--split-top)
				calc(var(--bg-page-x) + var(--tray-width) + var(--split-gap));
			border-radius: var(--bg-radius-card);
			corner-shape: var(--bg-corner);
			background: var(--bg-sunken);
			overflow: hidden;
		}
		.page .tray,
		.page .tray.open,
		.page .tray.open.full {
			top: var(--tray-desktop-top);
			left: var(--bg-page-x);
			width: min(var(--tray-width), calc(100% - 2 * var(--bg-page-x)));
			padding-bottom: 0;
			border-radius: 0;
			background: transparent;
			box-shadow: none;
		}
		.tray-head {
			padding: 0 0 16px;
		}
		.tray-title {
			font-size: clamp(24px, 3vw, 32px);
			font-weight: 600;
			letter-spacing: -0.02em;
			line-height: 1.1;
		}
		.page .tray .results {
			padding: 0 0 64px;
		}
		.controls {
			top: calc(var(--tray-desktop-top) + 12px);
			right: calc(var(--bg-page-x) + 12px);
			left: calc(var(--bg-page-x) + var(--tray-width) + var(--split-gap) + 12px);
		}
		.search-area {
			top: calc(var(--tray-desktop-top) + 12px);
			left: calc((100% + var(--tray-width) + var(--split-gap)) / 2);
			translate: -50% 0;
		}
	}
	@media (max-width: 899px) {
		.tray-head {
			flex-direction: column;
			justify-content: flex-start;
			gap: 10px;
			padding: 10px 16px 12px;
		}
		.grab {
			position: static;
			background: var(--bg-hairline);
			translate: none;
			border-radius: 2px;
		}
		.tray-count {
			position: static;
			max-width: 100%;
			margin: 0;
			font-size: 15px;
			font-weight: 600;
			letter-spacing: normal;
			translate: none;
		}
	}
</style>
