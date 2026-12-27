<script lang="ts">
	import { loadQuote } from '#lib/api/pricing.ts';
	import { discountRow } from '#lib/stays/guestDiscount.ts';
	import {
		nightsCount,
		onHostPage,
		quotedLine,
		tooShortFor,
		type Quote
	} from '#lib/stays/quote.ts';
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { onMount, untrack } from 'svelte';
	import { useClerkContext } from 'svelte-clerk';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { shareInterest } from '#lib/api/emailPreferences.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';
	import { openConversation } from '#lib/api/messages.ts';
	import { openAuthFromLink, requireAccount } from '#lib/auth/authOverlay.svelte.ts';
	import { toggleSavedStay } from '#lib/stays/saveToWishlist.svelte.ts';
	import { isSaved } from '#lib/stays/wishlists.svelte.ts';
	import { resolve } from '$app/paths';
	import { Avatar, Button, VerifiedBadge } from '#lib/brand/index.ts';
	import Stamp from '#lib/components/Stamp.svelte';
	import PriceCompare from '#lib/components/PriceCompare.svelte';
	import { hostCheckout as hostCheckoutPrice } from '#lib/api/hostCheckout.ts';
	import { loadStayRules } from '#lib/api/stayRules.ts';
	import { handoffQuery } from '#lib/stays/handoff.ts';
	import { NO_RULES, closedRanges, minimumStay, type StayRules } from '#lib/stays/stayRules.ts';
	import type { CheckoutGuests, CheckoutStay } from '#lib/api/checkoutQuote.ts';
	import ReserveCard from '#lib/components/ReserveCard.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import Laurel from '#lib/components/Laurel.svelte';
	import RatingSummary from '#lib/components/RatingSummary.svelte';
	import RareGem from '#lib/components/RareGem.svelte';
	import { amenityHighlights } from '#lib/stays/stayHighlights.ts';
	import { isRareFind, reviewHighlights } from '#lib/stays/badges.ts';
	import { safetyFacts } from '#lib/stays/safety.ts';
	import ReviewCard from '#lib/components/ReviewCard.svelte';
	import ReviewGrid from '#lib/components/ReviewGrid.svelte';
	import ReviewSummary from '#lib/components/ReviewSummary.svelte';
	import ReviewCardsSkeleton from '#lib/components/skeletons/ReviewCardsSkeleton.svelte';
	import type { ListingReviews } from '#lib/trips/types.ts';
	import type { Stay } from '#lib/stays/types.ts';
	import { formatClock } from '#lib/trips/trips.ts';
	import { PETS_ALLOWED_RULE, hostRules } from '#lib/stays/houseRules.ts';
	import ListingGallery from '#lib/components/ListingGallery.svelte';
	import BookingFields from '#lib/components/BookingFields.svelte';
	import DatesSheet from '#lib/components/DatesSheet.svelte';
	import { requestQuery, isoDay } from '#lib/requests/tripChange.ts';
	import { keepTrip, keptTrip } from '#lib/requests/tripMemory.ts';
	import { loadBooked } from '#lib/api/availability.ts';
	import { openSelection, type BookedRange } from '#lib/stays/availability.ts';
	import { searchedDates } from '#lib/stays/searchedDates.ts';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import AppBanner from '#lib/components/AppBanner.svelte';
	import ReportButton from '#lib/components/ReportButton.svelte';
	import ReportDialog from '#lib/components/ReportDialog.svelte';
	import { signedInToReport } from '#lib/reports/startReport.ts';
	import { requestPledge } from '#lib/ui/pledge.svelte.ts';
	import { SHOWN, nextScrollTuck } from '#lib/ui/scrollTuck.ts';
	import { recordCityVisit } from '#lib/stays/cityVisits.ts';
	import { recordViewedStay } from '#lib/stays/viewedStays.svelte.ts';
	import { dragScroll } from '#lib/dragScroll.ts';
	import NearbyMap from '#lib/components/NearbyMap.svelte';
	import { amenityIcon } from '#lib/stays/amenityIcons.ts';
	import { listingTripStatus } from '#lib/trips/listingTrip.ts';
	import { useListingTrip } from '#lib/trips/listingTrip.svelte.ts';
	import {
		exactNightly,
		formatDollars,
		formatUsd,
		airbnbLink,
		airbnbTotal as airbnbTotalFor,
		nightlyPrice,
		nightlyWas,
		savingLabel,
		stayCharge,
		photoTour
	} from '#lib/stays/stayPricing.ts';
	import { swipeDismiss } from '#lib/ui/swipeDismiss.ts';

	const SHARE_NOTE_MS = 2000;
	const PHONE_QUERY = '(max-width: 720px)';
	const GALLERY_END_MARGIN_PX = 80;
	const VISIBLE_AMENITIES = 10;
	const VISIBLE_REVIEWS = 6;
	const BEDROOM_STEP_PX = 212;
	const MS_PER_NIGHT = 86400000;
	const RAY_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
	const oneDecimal = (value: number | null) => Math.min(5, value ?? 0).toFixed(1);

	interface Props {
		stay: Stay;
		reviews: Promise<ListingReviews>;
		onback: () => void;
	}

	let { stay, reviews: arrivingReviews, onback }: Props = $props();

	const clerk = useClerkContext();

	const NO_REVIEWS: ListingReviews = { count: 0, average: 0, reviews: [], categories: {} };
	let reviews = $state<ListingReviews | null>(null);
	const reviewData = $derived(reviews ?? NO_REVIEWS);

	$effect(() => {
		let current = true;
		reviews = null;
		void arrivingReviews.then((loaded) => {
			if (current) reviews = loaded;
		});
		return () => {
			current = false;
		};
	});

	$effect(() => {
		recordCityVisit(stay.location);
		recordViewedStay(stay.id);
		void shareInterest({ listing_id: stay.id });
	});
	const hostName = $derived(stay.host.name);
	const hostPhoto = $derived(stay.host.avatarUrl || undefined);
	const profileLabel = $derived(`View ${stay.host.name}’s profile`);
	const tourSections = $derived(photoTour(stay));
	const hostHref = $derived(resolve('/users/[id]', { id: stay.host.id }));
	const typeLabel = $derived(`Entire ${stay.type.toLowerCase()}`);
	const highlightedAmenities = $derived(amenityHighlights(stay.amenities));
	const praised = $derived(reviewHighlights(reviewData));
	const safety = $derived(safetyFacts(stay.amenities));
	const petsAllowed = $derived(
		stay.amenities.some((item) => item.toLowerCase().includes('pet')) ||
			stay.rules.includes(PETS_ALLOWED_RULE)
	);
	const bedroomCards = $derived(
		Array.from({ length: stay.bedrooms }, (_, index) => ({
			name: `Bedroom ${index + 1}`,
			photoIndex: bedroomPhotoIndex(stay.photoAlts ?? [], index + 1)
		}))
	);
	let barScroll = $state.raw(SHOWN);

	let gallery = $state<{ openPhoto: (index: number) => void; openTour: () => void }>();
	let galleryHeight = $state(0);

	let pastGallery = $state(false);

	function trackScroll() {
		barScroll = nextScrollTuck(barScroll, window.scrollY);
		pastGallery = window.scrollY > galleryHeight - GALLERY_END_MARGIN_PX;
	}

	let bookingCard = $state<HTMLElement>();
	let bookingFields = $state<{ openDates: () => void }>();
	let bookingInView = $state(true);

	$effect(() => {
		if (!bookingCard) return;
		const watcher = new IntersectionObserver((entries) => {
			bookingInView = entries.at(-1)?.isIntersecting ?? true;
		});
		watcher.observe(bookingCard);
		return () => {
			watcher.disconnect();
		};
	});

	const showSectionBar = $derived(pastGallery && !bookingInView);

	const SECTION_LINKS = [
		{ id: 'photos', label: 'Photos' },
		{ id: 'rooms', label: 'Rooms' },
		{ id: 'amenities', label: 'Amenities' },
		{ id: 'reviews', label: 'Reviews' },
		{ id: 'location', label: 'Location' }
	];

	function jumpToSection(id: string) {
		document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	let bedroomRow = $state<HTMLElement>();
	let bedroomsBefore = $state(false);
	let bedroomsMore = $state(false);

	function bedroomPhotoIndex(alts: string[], number: number): number {
		const exact = alts.findIndex((alt) => new RegExp(`bedroom\\s*${number}\\b`, 'i').test(alt));
		if (exact >= 0) return exact;
		return number === 1 ? alts.findIndex((alt) => /bedroom/i.test(alt)) : -1;
	}

	function updateBedroomEdges() {
		if (!bedroomRow) return;
		bedroomsBefore = bedroomRow.scrollLeft > 4;
		bedroomsMore = bedroomRow.scrollLeft + bedroomRow.clientWidth < bedroomRow.scrollWidth - 4;
	}

	function scrollBedrooms(direction: 1 | -1) {
		bedroomRow?.scrollBy({ left: direction * BEDROOM_STEP_PX, behavior: 'smooth' });
	}

	function openBedroom(photoIndex: number) {
		if (photoIndex >= 0) gallery?.openPhoto(photoIndex);
		else gallery?.openTour();
	}

	$effect(() => {
		if (!bedroomRow) return;
		updateBedroomEdges();
		const observer = new ResizeObserver(updateBedroomEdges);
		observer.observe(bedroomRow);
		return () => {
			observer.disconnect();
		};
	});
	let rules = $state.raw<StayRules>(NO_RULES);
	let start = $state<Date | null>(null);
	let end = $state<Date | null>(null);
	const houseRules = $derived([
		{ icon: 'checkin', text: `Check-in after ${formatClock(stay.checkInTime)}` },
		{ icon: 'checkout', text: `Checkout before ${formatClock(stay.checkOutTime)}` },
		{
			icon: 'moon',
			text: minimumStay(rules, stay.minimumNights, start)
		},
		{ icon: 'guests', text: `${stay.guests} guests maximum` },
		{ icon: 'pets', text: petsAllowed ? 'Pets allowed' : 'No pets' },
		...hostRules(stay.rules, stay.rulesSet)
			.filter((text) => text !== PETS_ALLOWED_RULE)
			.map((text) => ({ icon: text.startsWith('Quiet hours') ? 'quiet' : 'check', text }))
	]);

	const saved = $derived(isSaved(stay.id));
	let burstId = $state(0);
	let shareNote = $state('');
	let guests = $state({ adults: 1, children: 0, infants: 0, pets: 0 });
	let booked = $state<BookedRange[]>([]);
	let datesOpen = $state(false);
	let hostCheckoutOpen = $state(false);
	const closed = $derived(closedRanges(rules));
	const unavailable = $derived([...booked, ...closed]);
	const rareFind = $derived(isRareFind(booked, new Date()));

	function showBooked(ranges: BookedRange[]) {
		booked = ranges;
		({ start, end } = openSelection({ start, end }, ranges));
	}

	function showRules(found: StayRules) {
		rules = found;
		({ start, end } = openSelection({ start, end }, closedRanges(found)));
	}

	function restoreTrip(listingId: string) {
		const kept = keptTrip(listingId);
		if (!kept) {
			({ start, end } = searchedDates());
			return;
		}
		start = localDay(kept.start);
		end = localDay(kept.end);
		guests = { ...kept.party };
	}

	$effect(() => {
		const listingId = stay.id;
		let stale = false;
		booked = [];
		rules = NO_RULES;
		untrack(() => {
			restoreTrip(listingId);
		});
		void loadStayRules(listingId).then((found) => {
			if (!stale) showRules(found);
		});
		loadBooked(listingId)
			.then((ranges) => {
				if (!stale) showBooked(ranges);
			})
			.catch((failure: unknown) => {
				console.warn('Could not load booked dates', failure);
				if (!stale) showBooked([]);
			});
		return () => {
			stale = true;
		};
	});

	let amenitiesOpen = $state(false);
	let openingChat = $state(false);
	let reportingListing = $state(false);

	async function reportListing() {
		if (await signedInToReport()) reportingListing = true;
	}

	async function messageHost() {
		if (openingChat) return;
		openingChat = true;
		try {
			if (!(await requireAccount())) return;
			const conversation = await openConversation({ listingId: stay.id });
			await goto(resolve('/messages/[conversationId]', { conversationId: conversation.id }));
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			openingChat = false;
		}
	}
	let aboutOpen = $state(false);
	let reviewsOpen = $state(false);
	let rulesOpen = $state(false);

	const nights = $derived(
		start && end ? Math.round((end.getTime() - start.getTime()) / MS_PER_NIGHT) : 0
	);
	const nightly = $derived(nightlyPrice(stay));
	const was = $derived(nightlyWas(stay));
	const hasPrice = $derived(stay.total !== null);
	const hasRating = $derived(stay.rating !== null && stay.reviewCount > 0);
	let quote = $state<Quote | null>(null);

	$effect(() => {
		const listingId = stay.id;
		const from = start;
		const to = end;
		Boolean(clerk.auth.userId);
		let stale = false;
		quote = null;
		if (!from || !to || nights < 1) return;
		loadQuote(listingId, isoDay(from), isoDay(to))
			.then((found) => {
				if (!stale) quote = found;
			})
			.catch((failure: unknown) => {
				console.warn('Could not load the quote', failure);
			});
		return () => {
			stale = true;
		};
	});

	const onHostCheckout = $derived(onHostPage(quote));
	const subtotal = $derived(quote ? quote.stayCents / 100 : exactNightly(stay) * nights);
	const shownNights = $derived(quote ? quote.stayBeforeDiscountCents / 100 : subtotal);
	const discount = $derived(
		quote ? discountRow(quote, (cents) => formatDollars(cents / 100)) : null
	);
	const charge = $derived(quote ? quote.totalCents / 100 : stayCharge(stay, nights));
	const nightsLine = $derived(
		quote
			? quotedLine(quote, (cents) => formatDollars(cents / 100))
			: `${formatDollars(exactNightly(stay))} × ${nightsCount(nights)}`
	);
	const tooShort = $derived(
		start && rules.days.has(isoDay(start)) ? '' : tooShortFor(quote, nights)
	);
	const airbnbTotal = $derived(airbnbTotalFor(stay, nights));
	const airbnbHref = $derived(airbnbLink(stay));
	const airbnbExtra = $derived(Math.max(0, airbnbTotal - Math.round(charge)));
	const memberSavings = $derived(was > 0 ? (was - nightly) * nights : 0);
	const listingTrip = useListingTrip(
		() => stay.id,
		() => isoDay(new Date())
	);
	const myTrip = $derived.by(() => {
		const trip = listingTrip.trip;
		if (!trip) return undefined;
		return {
			...listingTripStatus(trip),
			dates: `${formatShort(localDay(trip.startsOn))} – ${formatShort(localDay(trip.endsOn))}`,
			href: resolve('/trips/[id]', { id: trip.id })
		};
	});
	const bookingAction = $derived(start && end ? 'Reserve' : 'Check availability');
	let reserveHint = $state('');
	let interactive = $state(false);
	let summarySettled = $state(false);

	onMount(() => {
		interactive = true;
		trackScroll();
	});

	function askForDates() {
		if (window.matchMedia(PHONE_QUERY).matches) {
			datesOpen = true;
			return;
		}
		bookingCard?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
		bookingFields?.openDates();
	}

	async function leaveForHost(dates: CheckoutStay, party: CheckoutGuests) {
		keepTrip(
			{
				listing: stay.id,
				start: dates.startsOn,
				end: dates.endsOn,
				guests: party.adults + party.children
			},
			guests
		);
		hostCheckoutOpen = false;
		const page = resolve('/stays/[id]/checkout', { id: stay.id });
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(`${page}?${handoffQuery(dates, party)}`);
	}

	async function reserve(event?: Event) {
		event?.preventDefault();
		reserveHint = '';
		if (tooShort) {
			reserveHint = tooShort;
			if (window.matchMedia(PHONE_QUERY).matches) datesOpen = true;
			return;
		}
		if (!start || !end) {
			askForDates();
			return;
		}
		reserveHint = '';
		if (onHostCheckout) {
			hostCheckoutOpen = true;
			return;
		}
		if (!(await requestPledge('guest'))) return;
		try {
			if (!(await requireAccount())) return;
		} catch {
			reserveHint = 'We could not reach the server. Check your connection and try again.';
			return;
		}
		const trip = {
			listing: stay.id,
			start: isoDay(start),
			end: isoDay(end),
			guests: guests.adults + guests.children
		};
		keepTrip(trip, guests);
		const query = requestQuery(trip);
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(`${resolve('/request')}?${query}`);
	}
	const shortDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
	const dateSummary = $derived(start && end ? shortDay.formatRange(start, end) : 'Add dates');

	function localDay(isoDate: string) {
		return new Date(`${isoDate}T00:00`);
	}

	function formatShort(day: Date) {
		return shortDay.format(day);
	}

	function toggleSaved() {
		return toggleSavedStay(stay.id, {
			image: stay.photos[0],
			onsaved: () => {
				burstId += 1;
			}
		});
	}

	async function share() {
		const url = window.location.href;
		try {
			if (typeof navigator.share === 'function') {
				await navigator.share({ title: stay.title, url });
				return;
			}
			await navigator.clipboard.writeText(url);
			shareNote = 'Link copied';
			setTimeout(() => {
				shareNote = '';
			}, SHARE_NOTE_MS);
		} catch {
			shareNote = '';
		}
	}
</script>

<svelte:head>
	<title>{stay.title} · {stay.location} · Better Guests</title>
	<meta name="description" content={stay.quickTake} />
	<link rel="canonical" href={`${page.url.origin}${page.url.pathname}`} />
</svelte:head>

<svelte:window onscroll={trackScroll} />

<div class="page" {@attach swipeDismiss({ ondismiss: onback, page: true })}>
	<AppBanner />
	<SiteBarSlot hideOnMobile back hidden={barScroll.tucked} />

	{#snippet heartGlyph()}
		<span class="heart">
			{#key burstId}
				{#if saved}
					<svg class="rays" viewBox="0 0 24 24" aria-hidden="true">
						{#each RAY_ANGLES as angle (angle)}
							<line
								class="ray"
								x1="12"
								y1="-1"
								x2="12"
								y2="-3.5"
								transform="rotate({angle} 12 12)"
							/>
						{/each}
					</svg>
				{/if}
			{/key}
			<span class="glyph" class:pop={saved}><Icon name="bookmark" filled={saved} /></span>
		</span>
	{/snippet}

	{#snippet roundActions()}
		<button class="round" type="button" aria-label={shareNote || 'Share'} onclick={share}>
			<Icon name="share" size={20} />
		</button>
		<button
			class="round"
			type="button"
			aria-label={saved ? 'Remove from saved' : 'Save'}
			aria-pressed={saved}
			onclick={toggleSaved}
		>
			{@render heartGlyph()}
		</button>
	{/snippet}

	<div class="section-bar" class:shown={showSectionBar} inert={!showSectionBar}>
		<div class="section-bar-inner">
			<nav class="section-links" aria-label="Sections">
				{#each SECTION_LINKS as link (link.id)}
					<button
						type="button"
						onclick={() => {
							jumpToSection(link.id);
						}}>{link.label}</button
					>
				{/each}
			</nav>
			<div class="section-price">
				<strong>{hasPrice ? `${formatUsd(nightly)} night` : 'Add dates for prices'}</strong>
				{#if hasRating}
					<span class="muted-line">
						<Icon name="star" size={12} filled />
						{oneDecimal(stay.rating)} · {stay.reviewCount}
						{stay.reviewCount === 1 ? 'review' : 'reviews'}
					</span>
				{/if}
			</div>
			{#if myTrip}
				<Button href={myTrip.href} variant="accent" size="md">{myTrip.action}</Button>
			{:else}
				<Button onclick={reserve} variant="accent" size="md">{bookingAction}</Button>
			{/if}
		</div>
	</div>

	<main class="main">
		<div class="title-row">
			<div class="title-text">
				<span class="label">{stay.location}</span>
				<h1 class="serif">{stay.title}</h1>
			</div>
			<div class="tools">
				<Button variant="secondary" size="md" onclick={share}>
					{#snippet leading()}<Icon name="share" />{/snippet}
					{shareNote || 'Share'}
				</Button>
				<Button variant="secondary" size="md" aria-pressed={saved} onclick={toggleSaved}>
					{#snippet leading()}{@render heartGlyph()}{/snippet}
					{saved ? 'Saved' : 'Save'}
				</Button>
			</div>
		</div>

		<ListingGallery
			bind:this={gallery}
			bind:height={galleryHeight}
			title={stay.title}
			photos={stay.photos}
			sections={tourSections}
			{onback}
			actions={roundActions}
		/>

		<div class="columns">
			<div class="details">
				<section class="overview">
					<h2 class="serif">{typeLabel} in {stay.location}</h2>
					<p class="facts-line">
						{stay.guests} guests · {stay.bedrooms} bedrooms · {stay.baths} baths
					</p>
					{#if hasRating}
						<a
							class="stats"
							href="#reviews"
							aria-label="{oneDecimal(stay.rating)} stars, {stay.reviewCount} reviews"
						>
							<span class="stat">
								<strong>{oneDecimal(stay.rating)}</strong>
								<span class="stars">
									{#each [1, 2, 3, 4, 5] as star (star)}<Icon name="star" size={9} filled />{/each}
								</span>
							</span>
							{#if stay.badge}
								<span class="stat badge-stat">
									<Laurel side="left" size={40} />
									<strong>{stay.badge}</strong>
									<Laurel side="right" size={40} />
								</span>
							{/if}
							<span class="stat">
								<strong>{stay.reviewCount}</strong>
								<span class="stat-label">Reviews</span>
							</span>
						</a>
					{/if}
					{#if hasRating}
						<a class="favorite" href="#reviews">
							<span class="fav-crest">
								<Laurel side="left" />
								<strong>{stay.badge ?? 'Guest rated'}</strong>
								<Laurel side="right" />
							</span>

							<span class="fav-stat">
								<strong>{oneDecimal(stay.rating)}</strong>
								<span class="fav-stars">
									{#each [1, 2, 3, 4, 5] as star (star)}<Icon name="star" size={12} filled />{/each}
								</span>
							</span>
							<span class="fav-stat fav-count">
								<strong>{stay.reviewCount}</strong>
								<span>{stay.reviewCount === 1 ? 'Review' : 'Reviews'}</span>
							</span>
						</a>
					{/if}
				</section>
				<hr />

				<ul class="highlights">
					{#if stay.topPercent}
						<li>
							<span class="hl-icon"><Icon name="trophy" size={26} /></span>
							<span class="hl-text">
								<strong>Top {stay.topPercent}% of stays</strong>
							</span>
						</li>
					{/if}
					{#each praised as praise (praise.key)}
						<li>
							<span class="hl-icon"><Icon name={praise.icon} size={26} /></span>
							<span class="hl-text">
								<strong>{praise.title}</strong>
							</span>
						</li>
					{/each}
					{#if stay.host.replies}
						<li>
							<span class="hl-icon"><Icon name="chat" size={26} /></span>
							<span class="hl-text">
								<strong>Quick replies</strong>
							</span>
						</li>
					{/if}
					{#each highlightedAmenities as highlight (highlight.key)}
						<li>
							<span class="hl-icon hl-art">
								<img src={highlight.image} alt="" width="44" height="44" loading="lazy" />
							</span>
							<span class="hl-text">
								<strong>{highlight.label}</strong>
							</span>
						</li>
					{/each}
				</ul>
				<hr />

				<a class="host" href={hostHref} aria-label={profileLabel}>
					<span class="host-avatar">
						<Avatar name={stay.host.name} src={hostPhoto} />
						<span class="host-stamp" role="img" aria-label="Verified host">
							<Stamp size={22} color="var(--bg-trust)" />
						</span>
					</span>
					<span class="host-text">
						<span class="host-name">Hosted by {hostName}</span>
						<span class="muted-line">Hosting since {stay.host.since}</span>
					</span>
				</a>
				<hr />

				{#if !myTrip && nights && airbnbExtra > 0}
					<div class="phone-only">{@render priceCompare()}</div>
					<hr class="phone-only" />
				{/if}

				<section class="priority" aria-label="House rules">
					<div class="phone-rules">{@render houseRulesCard()}</div>
				</section>
				<hr />

				<section class="block" aria-labelledby="about-title">
					<h2 id="about-title" class="serif">About this place</h2>
					<p class="lead clamp">{stay.about[0]}</p>
					<Button variant="secondary" size="md" onclick={() => (aboutOpen = true)}>
						{#snippet trailing()}<Icon name="chevron" size={16} />{/snippet}
						Show more
					</Button>
				</section>
				<hr />

				<section id="rooms" class="block" aria-labelledby="sleep-title">
					<h2 id="sleep-title" class="serif">Where you’ll sleep</h2>
					<div class="bedrooms-frame">
						<ul
							class="bedrooms"
							bind:this={bedroomRow}
							use:dragScroll
							onscroll={updateBedroomEdges}
						>
							{#each bedroomCards as room (room.name)}
								<li class="bedroom-item">
									<button
										type="button"
										class="bedroom"
										aria-label="{room.name}. View photos"
										onclick={() => {
											openBedroom(room.photoIndex);
										}}
									>
										<Icon name="bed" size={26} />
										<span class="bedroom-name">{room.name}</span>
									</button>
								</li>
							{/each}
						</ul>
						{#if bedroomsBefore}
							<div class="bedrooms-fade start" aria-hidden="true"></div>
							<button
								type="button"
								class="bedrooms-arrow start"
								aria-label="Previous bedrooms"
								onclick={() => {
									scrollBedrooms(-1);
								}}
							>
								<Icon name="chevron" size={18} />
							</button>
						{/if}
						{#if bedroomsMore}
							<div class="bedrooms-fade end" aria-hidden="true"></div>
							<button
								type="button"
								class="bedrooms-arrow end"
								aria-label="Next bedrooms"
								onclick={() => {
									scrollBedrooms(1);
								}}
							>
								<Icon name="chevron" size={18} />
							</button>
						{/if}
					</div>
				</section>
				<hr />

				<section id="amenities" class="block" aria-labelledby="offers-title">
					<h2 id="offers-title" class="serif">What this place offers</h2>
					<ul class="amenities">
						{#each stay.amenities.slice(0, VISIBLE_AMENITIES) as amenity (amenity)}
							<li><Icon name={amenityIcon(amenity)} size={24} />{amenity}</li>
						{/each}
					</ul>
					{#if stay.amenities.length > 0}
						<Button variant="secondary" size="md" onclick={() => (amenitiesOpen = true)}>
							Show all {stay.amenities.length}
							{stay.amenities.length === 1 ? 'amenity' : 'amenities'}
						</Button>
					{/if}
				</section>
				<hr />

				<section id="reviews" class="block" aria-labelledby="reviews-title">
					{#if hasRating}
						<h2 id="reviews-title" class="visually-hidden">
							{oneDecimal(stay.rating)} stars, {stay.reviewCount}
							{stay.reviewCount === 1 ? 'review' : 'reviews'}
						</h2>
						<RatingSummary
							score={oneDecimal(stay.rating)}
							count={stay.reviewCount}
							badge={stay.badge}
							reviews={reviewData}
						/>
					{:else}
						<h2 id="reviews-title" class="serif">Reviews</h2>
					{/if}
					<ReviewSummary source="listing" id={stay.id} bind:settled={summarySettled} />
					{#if reviews === null || !summarySettled}
						<ReviewCardsSkeleton />
					{:else if reviewData.reviews.length > 0}
						<ReviewGrid
							reviews={reviewData.reviews.slice(0, VISIBLE_REVIEWS)}
							onmore={() => (reviewsOpen = true)}
						/>
						{#if reviewData.reviews.length > VISIBLE_REVIEWS}
							<Button variant="secondary" size="md" onclick={() => (reviewsOpen = true)}>
								Show all {reviewData.reviews.length} reviews
							</Button>
						{/if}
					{:else if hasRating}
						<p class="muted-line">Reviews didn’t load. Refresh to try again.</p>
					{:else}
						<p class="muted-line">No reviews yet</p>
					{/if}
				</section>
				<hr />

				<section id="location" class="block" aria-labelledby="where-title">
					<h2 id="where-title" class="serif">Where you’ll be</h2>
					{#key stay.id}
						<NearbyMap {stay} embedded />
					{/key}
					<span class="muted-line">Exact address shows after booking.</span>
				</section>
				<hr />

				<section class="block host-card" aria-labelledby="host-title">
					<h2 id="host-title" class="serif">Meet your host</h2>
					<div class="host-panel">
						<a class="host-id" href={hostHref}>
							<Avatar name={stay.host.name} src={hostPhoto} size="lg" />
							<strong>{hostName}</strong>
							<VerifiedBadge label="Verified host" />
						</a>
						<div class="host-copy">
							<strong>Host details</strong>
							<ul>
								<li><Icon name="cal" size={20} />Hosting since {stay.host.since}</li>
								<li><Icon name="idscan" size={20} />Identity checked by Better Guests</li>
								{#if stay.host.replies}
									<li><Icon name="chat" size={20} />Host {stay.host.replies}</li>
								{/if}
							</ul>
							<Button variant="dark" size="md" disabled={openingChat} onclick={messageHost}
								>Message host</Button
							>
							{#if onHostCheckout}
								<span class="muted-line">Pay only on your host’s secure checkout.</span>
							{:else if quote?.paysHere}
								<span class="muted-line">Keep payments on Better Guests.</span>
							{:else if quote}
								<span class="muted-line">Pay your host only after they confirm.</span>
							{/if}
							{#key stay.id}
								<ReportButton
									target="host"
									label="Report this host"
									name={stay.host.name}
									context={{ listingId: stay.id }}
								/>
							{/key}
						</div>
					</div>
				</section>
				<hr />

				<section class="block" aria-labelledby="know-title">
					<h2 id="know-title" class="serif">Things to know</h2>
					<div class="know">
						<div class="know-col">
							<strong>Safety and access</strong>
							<ul>
								<li><Icon name="idscan" size={20} />ID required for guests</li>
								{#each safety as fact (fact)}
									<li><Icon name="check" size={20} />{fact}</li>
								{/each}
							</ul>
						</div>
					</div>
				</section>
				<hr />
				<Button variant="ghost" size="sm" class="report" onclick={reportListing}>
					Report this listing
				</Button>
				<div class="phone-only">{@render rareFindCard()}</div>
				{#key stay.id}
					<ReportDialog
						bind:open={reportingListing}
						target="listing"
						context={{ listingId: stay.id }}
					/>
				{/key}
			</div>

			<div class="sidebar" class:bar-tucked={barScroll.tucked}>
				<aside id="booking" class="booking" aria-label="Book this stay" bind:this={bookingCard}>
					{#if hasPrice}
						<div class="price-row">
							<span class="serif price">{formatUsd(nightly)}</span>
							<span class="muted-line">
								night{#if was > 0}
									· <s>{formatUsd(was)}</s>{/if}
							</span>
						</div>
						{#if savingLabel(stay)}
							<span class="saving">{savingLabel(stay)}</span>
						{/if}
					{/if}

					{#if myTrip}
						<div class="my-trip" role="status">
							<strong class="serif">{myTrip.headline}</strong>
							<span class="muted-line">{myTrip.dates}</span>
						</div>
						<Button size="md" href={myTrip.href} variant="accent" fullWidth>{myTrip.action}</Button>
					{:else}
						<form class="book-form" onsubmit={reserve}>
							<BookingFields
								bind:this={bookingFields}
								bind:start
								bind:end
								bind:guests
								maxGuests={stay.guests}
								{petsAllowed}
								booked={unavailable}
								{rules}
							/>
							{#if !onHostCheckout}
								<Button
									size="md"
									type={interactive && listingTrip.checked ? 'submit' : 'button'}
									variant="accent"
									fullWidth
									loading={!interactive || !listingTrip.checked}>{bookingAction}</Button
								>
							{/if}
							<ErrorToast message={reserveHint || tooShort} />
						</form>

						{#if onHostCheckout}
							{@render hostCheckout()}
						{:else}
							{@render priceCompare()}
						{/if}

						{#if nights && !onHostCheckout}
							<dl class="breakdown">
								<div>
									<dt>{nightsLine}</dt>
									<dd>{formatDollars(shownNights)}</dd>
								</div>
								{#if discount}
									<div>
										<dt>{discount.label}</dt>
										<dd>{discount.amount}</dd>
									</div>
								{/if}
								{#if memberSavings > 0}
									<div class="save-row">
										<dt>Member savings</dt>
										<dd>You save {formatUsd(memberSavings)}</dd>
									</div>
								{/if}
								<div class="total">
									<dt>Total</dt>
									<dd>{formatDollars(charge)}</dd>
								</div>
							</dl>
						{/if}
					{/if}

					{#if !clerk.auth.userId}
						<span class="center muted-line">
							Already a member? <a
								href={resolve('/sign-in/[...rest]', { rest: '' })}
								onclick={openAuthFromLink}>Log in</a
							>
						</span>
					{/if}
					{#if !myTrip && !onHostCheckout}
						<hr />
						<div class="assurance">
							<span>
								{#if quote?.paysHere}
									Stripe holds your card. You are charged only if the host accepts.
								{:else if quote}
									You pay the host after they confirm. No refunds.
								{:else}
									You pay only if the host accepts.
								{/if}
							</span>
						</div>
					{/if}
				</aside>
				{@render houseRulesCard()}
				{@render rareFindCard()}
			</div>
		</div>
	</main>

	<div class="reserve-bar">
		{#if myTrip}
			<div class="reserve-trip" role="status">
				<strong>{myTrip.headline}</strong>
				<span class="muted-line">{myTrip.dates}</span>
			</div>
			<Button href={myTrip.href} variant="accent" size="md">{myTrip.action}</Button>
		{:else}
			<button type="button" class="reserve-text" onclick={() => (datesOpen = true)}>
				{#if nights && !onHostCheckout}
					<span>
						{#if was > 0}
							<s class="was-total">{formatDollars(was * nights)}</s>
						{/if}
						<strong class="bar-total">{formatDollars(charge)}</strong>
					</span>
					<span class="muted-line">
						for {nights} night{nights === 1 ? '' : 's'} · {dateSummary}
					</span>
				{:else}
					<span>
						From <strong>{formatUsd(nightly)}</strong> night
					</span>
					<span class="muted-line">{dateSummary}</span>
				{/if}
			</button>
			<Button onclick={reserve} variant="accent" size="md">{bookingAction}</Button>
		{/if}
	</div>
</div>

{#snippet hostCheckout()}
	<ReserveCard
		listingId={stay.id}
		startsOn={start ? isoDay(start) : null}
		endsOn={end ? isoDay(end) : null}
		{guests}
		fetchQuote={hostCheckoutPrice(quote?.bookingLink ?? false)}
		onreserve={leaveForHost}
	/>
{/snippet}

<Modal bind:open={hostCheckoutOpen} narrow title="Your stay">
	{@render hostCheckout()}
</Modal>

{#snippet priceCompare()}
	{#if nights && airbnbExtra > 0}
		<PriceCompare {charge} {airbnbTotal} extra={airbnbExtra} href={airbnbHref} />
	{/if}
{/snippet}

{#snippet rareFindCard()}
	{#if rareFind && !myTrip}
		<p class="rare-find">
			<RareGem />
			<span>
				<strong>Rare find!</strong> Most nights in the next two months are booked
			</span>
		</p>
	{/if}
{/snippet}

{#snippet houseRulesCard()}
	<article class="pcard">
		<h2 class="serif">House rules</h2>
		<ul class="rules">
			{#each houseRules.slice(0, 4) as rule, index (index)}
				<li><Icon name={rule.icon} size={20} />{rule.text}</li>
			{/each}
		</ul>
		<Button variant="secondary" size="md" onclick={() => (rulesOpen = true)}>Show more</Button>
	</article>
{/snippet}

<Modal bind:open={aboutOpen} title="About this place">
	<div class="prose">
		{#each stay.about as paragraph (paragraph)}
			<p>{paragraph}</p>
		{/each}
	</div>
</Modal>

<Modal bind:open={amenitiesOpen} title="What this place offers">
	<ul class="amenity-list">
		{#each stay.amenities as amenity (amenity)}
			<li><Icon name={amenityIcon(amenity)} size={24} />{amenity}</li>
		{/each}
	</ul>
</Modal>

<Modal bind:open={reviewsOpen} title="Reviews">
	<ul class="reviews">
		{#each reviewData.reviews as review (review.id)}
			<li>
				<ReviewCard {review} />
			</li>
		{/each}
	</ul>
</Modal>

<DatesSheet bind:open={datesOpen} bind:start bind:end booked={unavailable} {rules} />

<Modal bind:open={rulesOpen} title="House rules">
	<ul class="amenity-list">
		{#each houseRules as rule, index (index)}
			<li><Icon name={rule.icon} size={24} />{rule.text}</li>
		{/each}
	</ul>
</Modal>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}

	a {
		color: inherit;
	}

	hr {
		height: 1px;
		margin: 0;
		border: 0;
		background: var(--bg-hairline);
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.page {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		background: var(--bg-ground);
	}

	.serif {
		font-family: var(--bg-sans);
		font-weight: 500;
		font-optical-sizing: auto;
		letter-spacing: -0.06em;
	}

	.label {
		color: var(--bg-ink-2);
		font-size: 15px;
		font-weight: 500;
	}

	.muted-line {
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.5;
	}

	.main {
		--listing-max: var(--bg-detail-max);
		display: flex;
		flex-direction: column;
		gap: 32px;
		box-sizing: border-box;
		width: 100%;
		max-width: calc(var(--listing-max) + 2 * var(--bg-page-x));
		margin-inline: auto;
		padding: 16px var(--bg-page-x) 96px;
	}

	.title-row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16px;
	}
	.title-text {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	h1 {
		margin: 0;
		font-size: clamp(30px, 3vw, 40px);
		line-height: 1.05;
	}

	.tools {
		--dots-size: 48px;
		--dots-border: 1px solid var(--bg-secondary-border);
		--dots-surface: var(--bg-card);
		--dots-ink: var(--bg-ink);
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.heart {
		position: relative;
		display: inline-flex;
	}
	.glyph {
		display: inline-flex;
	}
	.rays {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}
	.ray {
		stroke: var(--bg-accent);
		stroke-width: 1.4;
		stroke-linecap: round;
		opacity: 0;
	}
	@media (prefers-reduced-motion: no-preference) {
		.glyph.pop {
			animation: heart-pop 500ms
				linear(
					0,
					0.009,
					0.035 2.1%,
					0.141 4.4%,
					0.723 12.9%,
					0.938 16.7%,
					1.017 19.4%,
					1.099 24.3%,
					1.108 26%,
					1.067 31.3%,
					0.992 39.1%,
					0.985 49.7%,
					1
				)
				both;
		}
		.ray {
			animation: ray-out 550ms var(--bg-card-ease) forwards;
		}
	}
	@keyframes heart-pop {
		from {
			scale: 0.55;
		}
		to {
			scale: 1;
		}
	}
	@keyframes ray-out {
		from {
			opacity: 1;
			translate: 0 0;
		}
		to {
			opacity: 0;
			translate: 0 -5px;
		}
	}

	.columns {
		display: flex;
		align-items: flex-start;
		gap: clamp(24px, 5vw, 64px);
	}
	.details {
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
		gap: 32px;
		min-width: 0;
	}

	.overview {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	h2 {
		margin: 0;
		font-size: 22px;
		font-weight: 400;
		line-height: 1.1;
	}
	h2.serif {
		letter-spacing: -0.03em;
	}
	.facts-line {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 16px;
	}

	.host {
		display: flex;
		align-items: center;
		gap: 16px;
		width: fit-content;
		max-width: 100%;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		text-decoration: none;
		user-select: none;
	}
	.host:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
	}
	.host :global(.bg-avatar),
	.host-id :global(.bg-avatar) {
		transition: box-shadow var(--bg-hover-time) var(--bg-hover-ease);
	}
	@media (hover: hover) {
		.host:hover :global(.bg-avatar),
		.host-id:hover :global(.bg-avatar) {
			box-shadow: 0 0 0 2px var(--bg-ink);
		}
	}
	.host-avatar {
		position: relative;
		display: flex;
		flex: 0 0 auto;
	}
	.host-stamp {
		position: absolute;
		right: -4px;
		bottom: -4px;
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ground);
	}
	.host-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.host-name {
		overflow: hidden;
		font-size: 17px;
		font-weight: 500;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.highlights {
		display: flex;
		flex-direction: column;
		gap: 24px;
	}
	.highlights li {
		display: flex;
		align-items: center;
		gap: 20px;
	}
	.hl-icon {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 28px;
	}
	.hl-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: 16px;
	}

	.block {
		display: flex;
		flex-direction: column;
		gap: 16px;
		scroll-margin-top: 96px;
	}
	.block > :global(a),
	.block > :global(button) {
		align-self: flex-start;
	}
	@media (min-width: 721px) {
		.block {
			gap: 32px;
		}
	}
	.lead {
		max-width: 680px;
		margin: 0;
		font-size: 17px;
		font-weight: 300;
		line-height: 1.6;
	}
	.clamp {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 4;
		line-clamp: 4;
	}

	.bedrooms-frame {
		position: relative;
		--shadow-room: 40px;
		--shadow-side: min(var(--shadow-room), var(--bg-page-x));
	}
	.bedrooms {
		display: flex;
		gap: 12px;
		margin: calc(-1 * var(--shadow-room)) calc(-1 * var(--shadow-side));
		padding: var(--shadow-room) var(--shadow-side);
		scroll-padding-inline: var(--shadow-side);
		overflow-x: auto;
		list-style: none;
		overscroll-behavior-x: contain;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
		cursor: grab;
		user-select: none;
	}
	.bedrooms::-webkit-scrollbar {
		display: none;
	}
	.bedrooms:global([data-dragging]) {
		cursor: grabbing;
	}
	.bedroom-item {
		flex: 0 0 200px;
		scroll-snap-align: start;
	}
	.bedroom {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		box-sizing: border-box;
		width: 100%;
		padding: var(--bg-card-pad);
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: inherit;
	}
	.bedroom:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.bedroom {
			transition:
				box-shadow 360ms var(--bg-card-ease),
				translate 360ms var(--bg-card-ease);
		}
	}
	@media (hover: hover) {
		.bedroom:hover {
			box-shadow: var(--bg-shadow-raised);
			translate: 0 -2px;
		}
	}
	.bedrooms-fade {
		position: absolute;
		top: -12px;
		bottom: -12px;
		z-index: 1;
		width: calc(var(--shadow-side) + 64px);
		background: linear-gradient(var(--fade-to), var(--bg-ground), transparent);
		-webkit-backdrop-filter: blur(6px);
		backdrop-filter: blur(6px);
		-webkit-mask-image:
			linear-gradient(var(--fade-to), #000 25%, transparent),
			linear-gradient(transparent, #000 12px calc(100% - 12px), transparent);
		mask-image:
			linear-gradient(var(--fade-to), #000 25%, transparent),
			linear-gradient(transparent, #000 12px calc(100% - 12px), transparent);
		-webkit-mask-composite: source-in;
		mask-composite: intersect;
		pointer-events: none;
	}
	.bedrooms-fade.start {
		--fade-to: to right;
		left: calc(-1 * var(--shadow-side));
	}
	.bedrooms-fade.end {
		--fade-to: to left;
		right: calc(-1 * var(--shadow-side));
	}
	.bedrooms-arrow {
		position: absolute;
		top: 50%;
		z-index: 2;
		display: none;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		cursor: pointer;
		translate: 0 -50%;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.bedrooms-arrow.start {
		left: 0;
	}
	.bedrooms-arrow.start :global(svg) {
		rotate: 180deg;
	}
	.bedrooms-arrow.end {
		right: 0;
	}
	@media (hover: hover) and (pointer: fine) {
		.bedrooms-arrow {
			display: flex;
		}
	}
	.bedrooms-arrow:hover {
		background: var(--bg-sunken);
	}
	.bedrooms-arrow:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.bedroom-name {
		margin-top: 8px;
		font-size: 16px;
		font-weight: 500;
	}

	.amenities {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20px 32px;
		font-size: 16px;
	}
	.amenities li,
	.amenity-list li {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.amenity-list {
		display: flex;
		flex-direction: column;
		font-size: 16px;
	}
	.amenity-list li {
		padding: 18px 0;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.amenity-list li:last-child {
		border-bottom: 0;
	}

	#reviews {
		gap: 32px;
	}
	.reviews {
		display: flex;
		flex-direction: column;
		gap: 32px;
	}

	.host-panel {
		display: grid;
		grid-template-columns: minmax(0, 280px) minmax(0, 1fr);
		align-items: start;
		gap: 32px;
	}
	.host-id {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		padding: 32px;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		text-align: center;
		text-decoration: none;
	}
	.host-id strong {
		max-width: 100%;
		font-size: 22px;
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	.host-copy {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 16px;
	}
	.host-copy ul {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 15px;
	}
	.host-copy li {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.priority {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.pcard {
		display: flex;
		flex-direction: column;
		gap: 24px;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	.rules {
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin: 0;
		padding: 0;
		font-size: 15px;
		list-style: none;
	}
	.rules li {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.pcard :global(.bg-button) {
		align-self: flex-start;
	}
	.phone-rules,
	.phone-only {
		display: none;
	}
	.know {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 32px;
	}
	.know-col {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 14px;
	}
	.know-col :global(.bg-button.ghost) {
		padding: 0;
	}
	.know-col ul {
		display: flex;
		flex-direction: column;
		gap: 12px;
		font-size: 15px;
	}
	.know-col li {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.sidebar {
		--sidebar-top: 96px;
		position: sticky;
		top: var(--sidebar-top);
		z-index: 2;
		display: flex;
		flex: 0 0 clamp(300px, 33%, 372px);
		flex-direction: column;
		gap: 24px;
		min-width: 0;
	}
	.sidebar.bar-tucked {
		--sidebar-top: 24px;
	}
	.sidebar:has(:global([role='dialog'])) {
		z-index: 25;
	}
	@media (prefers-reduced-motion: no-preference) {
		.sidebar {
			transition: top 320ms cubic-bezier(0.2, 0.8, 0.2, 1);
		}
	}
	.rare-find {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 16px;
		margin: 0;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		font-size: 15px;
		line-height: 1.4;
	}
	.booking {
		display: flex;
		flex-direction: column;
		gap: 18px;
		box-sizing: border-box;
		min-width: 0;
		padding: 24px;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		scroll-margin-top: 96px;
	}
	.price-row {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 10px;
	}
	.price {
		color: var(--bg-primary);
		font-size: 48px;
		line-height: 1;
	}
	.saving {
		color: var(--bg-verified-ink);
		font-size: 13px;
		font-weight: 500;
	}
	.bar-total {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.my-trip,
	.reserve-trip {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.my-trip strong {
		font-size: 28px;
		line-height: 1.1;
	}
	.book-form {
		display: flex;
		flex-direction: column;
		gap: 18px;
	}
	.breakdown {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
		font-size: 15px;
	}
	.breakdown div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
	}
	.breakdown dt,
	.breakdown dd {
		margin: 0;
	}
	.breakdown .save-row dd {
		color: var(--bg-verified-ink);
		font-weight: 500;
	}
	.breakdown .total {
		padding-top: 14px;
		border-top: 1px solid var(--bg-hairline);
		font-weight: 600;
	}
	.assurance {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.5;
	}
	.assurance :global(svg) {
		flex: 0 0 auto;
		margin-top: 1px;
	}

	.stats {
		display: none;
	}
	.favorite {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 24px;
		margin-top: 16px;
		padding: 12px 28px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		text-decoration: none;
		transition: border-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.favorite:hover {
		border-color: var(--bg-secondary-border-hover);
	}
	.fav-crest {
		display: flex;
		align-items: center;
		gap: 4px;
		font-size: 18px;
		line-height: 1.15;
		text-align: center;
	}
	.fav-crest strong {
		max-width: 6em;
		font-weight: 600;
	}
	.fav-stat {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		font-size: 13px;
	}
	.fav-stat strong {
		font-size: 22px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.fav-stars {
		display: inline-flex;
		gap: 1px;
	}
	.fav-count {
		padding-left: 24px;
		border-left: 1px solid var(--bg-hairline);
	}
	.hl-art {
		width: 44px;
		height: 44px;
	}
	.hl-art img {
		object-fit: contain;
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.was-total {
		margin-right: 6px;
		color: var(--bg-ink-3);
	}
	:global(.bg-button.report) {
		align-self: flex-start;
		margin-left: -14px;
	}

	.reserve-bar {
		display: none;
	}

	.section-bar {
		display: none;
	}
	#rooms,
	#amenities,
	#reviews,
	#location {
		scroll-margin-top: 96px;
	}
	@media (min-width: 901px) {
		.section-bar {
			position: fixed;
			top: 0;
			right: 0;
			left: 0;
			z-index: 30;
			display: block;
			background: var(--bg-ground);
			box-shadow: 0 1px 0 var(--bg-hairline);
			translate: 0 -100%;
			visibility: hidden;
		}
		.section-bar.shown {
			translate: none;
			visibility: visible;
		}
		.section-bar-inner {
			box-sizing: border-box;
			display: flex;
			align-items: center;
			gap: 32px;
			width: 100%;
			max-width: calc(var(--bg-detail-max) + 2 * var(--bg-page-x));
			margin-inline: auto;
			padding: 12px var(--bg-page-x);
		}
		.section-links {
			display: flex;
			flex: 1 1 0;
			gap: 8px;
			min-width: 0;
		}
		.section-links button {
			padding: 8px 12px;
			border: 0;
			border-radius: var(--bg-radius-pill);
			background: transparent;
			color: inherit;
			font: inherit;
			font-size: 15px;
			cursor: pointer;
		}
		.section-links button:focus-visible {
			outline: 2px solid var(--bg-focus);
			outline-offset: 2px;
		}
		.section-price {
			display: flex;
			flex-direction: column;
			align-items: flex-end;
			gap: 2px;
			font-size: 16px;
		}
		@media (hover: hover) {
			.section-links button:hover {
				background: var(--bg-sunken);
			}
		}
		@media (prefers-reduced-motion: no-preference) {
			.section-bar {
				transition:
					translate 240ms cubic-bezier(0.2, 0.8, 0.2, 1),
					visibility 240ms;
			}
		}
	}

	.prose {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.prose p {
		margin: 0;
		font-size: 16px;
		line-height: 1.6;
	}

	@media (max-width: 900px) {
		.main {
			padding-bottom: 152px;
		}
		.reserve-bar {
			position: fixed;
			right: 0;
			bottom: 0;
			left: 0;
			z-index: 40;
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 16px;
			padding: 12px var(--bg-page-x) calc(12px + env(safe-area-inset-bottom));
			border-top: 1px solid var(--bg-hairline);
			background: var(--bg-ground);
			box-shadow: var(--bg-shadow-up);
		}
		.reserve-text {
			flex: 1 1 0;
			min-width: 0;
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			gap: 2px;
			padding: 0;
			border: 0;
			background: transparent;
			color: inherit;
			font: inherit;
			font-size: 16px;
			text-align: left;
			cursor: pointer;
		}
		.host-panel {
			grid-template-columns: minmax(0, 1fr);
			gap: 24px;
		}
		.price {
			font-size: 40px;
		}
	}

	@media (max-width: 480px) {
		.amenities {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 720px) {
		:global(.bg-button.report) {
			align-self: stretch;
			margin-left: 0;
			display: flex;
			align-items: center;
			justify-content: center;
			box-sizing: border-box;
			width: 100%;
			height: 48px;
			border: 1px solid var(--bg-error);
			border-radius: var(--bg-radius-pill);
			color: var(--bg-error);
			font-size: 15px;
			font-weight: 500;
			text-decoration: none;
			transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
		}
		:global(.bg-button.report:hover) {
			background: color-mix(in srgb, var(--bg-error) 12%, transparent);
		}
		.sidebar {
			display: none;
		}
		.phone-rules,
		.phone-only {
			display: block;
		}
		.phone-only:empty {
			display: none;
		}
		.pcard :global(.bg-button) {
			align-self: stretch;
		}
		.block > :global(.bg-button.secondary),
		.block > div > :global(.bg-button.secondary) {
			display: flex;
			width: 100%;
		}
		.know-col {
			align-items: flex-start;
		}
		.title-row {
			justify-content: center;
		}
		.title-text {
			align-items: center;
			width: 100%;
			text-align: center;
		}
		.overview + hr {
			display: none;
		}
		.title-text .label {
			display: none;
		}
		.overview {
			align-items: center;
			gap: 6px;
			text-align: center;
		}
		.overview h2 {
			color: var(--bg-ink-2);
			font-family: var(--bg-sans);
			font-size: 14px;
			font-weight: 400;
			letter-spacing: 0;
			line-height: 1.4;
		}
		.facts-line {
			font-size: 14px;
		}
		.favorite {
			display: none;
		}
		.stats {
			display: grid;
			grid-auto-flow: column;
			grid-auto-columns: 1fr;
			align-items: center;
			box-sizing: border-box;
			width: 100%;
			margin-top: 18px;
			padding: 14px 0;
			border-top: 1px solid var(--bg-hairline);
			border-bottom: 1px solid var(--bg-hairline);
			text-decoration: none;
		}
		.stat {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 4px;
			padding: 0 8px;
			font-size: 14px;
		}
		.stat + .stat {
			border-left: 1px solid var(--bg-hairline);
		}
		.stat strong {
			font-size: 16px;
			font-weight: 600;
		}
		.stats:has(.badge-stat) {
			grid-template-columns: 1fr 1.6fr 1fr;
		}
		.badge-stat {
			flex-direction: row;
			justify-content: center;
			gap: 2px;
		}
		.badge-stat strong {
			max-width: 5em;
			font-family: var(--bg-serif);
			font-size: 18px;
			font-weight: 400;
			letter-spacing: -0.03em;
			line-height: 1.1;
		}
		.stars {
			display: inline-flex;
			gap: 1px;
		}
		.stat-label {
			font-size: 12px;
			font-weight: 500;
		}
		.title-row {
			order: 2;
			position: relative;
			z-index: 1;
			margin: -48px calc(-1 * var(--bg-page-x)) 0;
			padding: 32px var(--bg-page-x) 0;
			border-radius: var(--bg-radius-sheet) var(--bg-radius-sheet) 0 0;
			background: var(--bg-ground);
		}
		.columns {
			order: 3;
			position: relative;
			z-index: 1;
		}
		.columns:has(:global(.page.expanded)) {
			z-index: 60;
		}
		.tools {
			display: none;
		}
		h1 {
			font-size: 30px;
			line-height: 1.05;
			text-wrap: balance;
		}
		.main {
			gap: 16px;
			padding-top: 0;
			padding-bottom: 152px;
		}
		.tools {
			width: 100%;
		}
		.reserve-bar {
			position: fixed;
			right: 0;
			bottom: 0;
			left: 0;
			z-index: 40;
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px 16px;
			padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
			border-top: 1px solid var(--bg-hairline);
			background: var(--bg-ground);
		}
		.reserve-text {
			flex: 1 1 0;
			min-width: 0;
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			gap: 2px;
			padding: 0;
			border: 0;
			background: transparent;
			color: inherit;
			font: inherit;
			font-size: 16px;
			text-align: left;
			cursor: pointer;
		}
	}
</style>
