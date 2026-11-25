<script lang="ts">
	import { untrack } from 'svelte';
	import type { PageProps } from './$types';
	import { goto } from '$app/navigation';
	import { openAuthFromLink, requireAccount } from '#lib/auth/authOverlay.svelte.ts';
	import { toggleSavedStay } from '#lib/stays/saveToWishlist.svelte.ts';
	import { isSaved } from '#lib/stays/wishlists.svelte.ts';
	import { resolve } from '$app/paths';
	import { Avatar, Button } from '#lib/brand/index.ts';
	import Stamp from '#lib/components/Stamp.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import { BUNDLE_AMOUNT } from '#lib/cashback/constants.ts';
	import { openHowItWorks } from '#lib/content/howItWorks.svelte.ts';
	import PhotoTour from '#lib/components/PhotoTour.svelte';
	import BookingFields from '#lib/components/BookingFields.svelte';
	import RangeCalendar from '#lib/components/RangeCalendar.svelte';
	import { loadBooked } from '#lib/api/availability.ts';
	import { defaultSelection, type BookedRange } from '#lib/stays/availability.ts';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import { recordCityVisit } from '#lib/stays/cityVisits.ts';
	import { recordViewedStay } from '#lib/stays/viewedStays.svelte.ts';
	import { dragScroll } from '#lib/dragScroll.ts';
	import StayMap from '#lib/components/StayMap.svelte';
	import {
		formatUsd,
		nightlyPrice,
		nightlyWas,
		savingLabel,
		photoTour
	} from '#lib/stays/stayPricing.ts';

	const SHARE_NOTE_MS = 2000;
	const BUNDLES = [
		{
			name: 'Kitchen',
			tasks: [
				{ label: 'Dishwasher', image: 'kitchen' },
				{ label: 'Counters', image: 'task-wipe-counters' }
			]
		},
		{
			name: 'Beds and towels',
			tasks: [
				{ label: 'Strip beds', image: 'task-strip-bed' },
				{ label: 'Laundry', image: 'task-washing-machine' }
			]
		},
		{
			name: 'Lock-up',
			tasks: [
				{ label: 'Trash', image: 'task-take-out-trash' },
				{ label: 'Lights off', image: 'task-power-outlet' }
			]
		}
	];
	const MAX_MONEY_BACK = BUNDLE_AMOUNT * BUNDLES.length;
	const VISIBLE_AMENITIES = 8;
	const BEDROOM_STEP_PX = 212;
	const VISIBLE_REVIEWS = 4;
	const MS_PER_NIGHT = 86400000;
	const CATEGORY_OFFSETS: [string, number][] = [
		['Cleanliness', 0],
		['Accuracy', 0],
		['Check-in', 0],
		['Communication', 0],
		['Location', -0.1],
		['Value', -0.1]
	];
	const RAY_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
	const AMENITY_ICONS: Record<string, string> = {
		wifi: 'wifi',
		pool: 'pool',
		parking: 'parking',
		pet: 'pets'
	};

	function amenityIcon(amenity: string) {
		const text = amenity.toLowerCase();
		const match = Object.entries(AMENITY_ICONS).find(([key]) => text.includes(key));
		return match ? match[1] : 'check';
	}

	const oneDecimal = (value: number | null) => Math.min(5, value ?? 0).toFixed(1);

	let { data }: PageProps = $props();

	const stay = $derived(data.stay);

	$effect(() => {
		recordCityVisit(stay.location);
		recordViewedStay(stay.id);
	});
	const tourSections = $derived(photoTour(stay));
	const hostHref = $derived(resolve('/users/[id]', { id: stay.host.id }));
	const typeLabel = $derived(`Entire ${stay.type.toLowerCase()}`);
	const petsAllowed = $derived(stay.amenities.some((item) => item.toLowerCase().includes('pet')));
	const bedroomCards = $derived(
		Array.from({ length: stay.bedrooms }, (_, index) => ({
			name: `Bedroom ${index + 1}`,
			beds: index === 0 ? '1 king bed' : '1 queen bed',
			photoIndex: bedroomPhotoIndex(stay.photoAlts ?? [], index + 1)
		}))
	);
	let bedroomRow = $state<HTMLElement>();
	let bedroomsMore = $state(false);

	function bedroomPhotoIndex(alts: string[], number: number): number {
		const exact = alts.findIndex((alt) => new RegExp(`bedroom\\s*${number}\\b`, 'i').test(alt));
		if (exact >= 0) return exact;
		return number === 1 ? alts.findIndex((alt) => /bedroom/i.test(alt)) : -1;
	}

	function updateBedroomsMore() {
		if (!bedroomRow) return;
		bedroomsMore = bedroomRow.scrollLeft + bedroomRow.clientWidth < bedroomRow.scrollWidth - 4;
	}

	function scrollBedrooms() {
		bedroomRow?.scrollBy({ left: BEDROOM_STEP_PX, behavior: 'smooth' });
	}

	function openBedroom(photoIndex: number) {
		if (photoIndex >= 0) openPhoto(photoIndex);
		else tourOpen = true;
	}

	$effect(() => {
		if (!bedroomRow) return;
		updateBedroomsMore();
		const observer = new ResizeObserver(updateBedroomsMore);
		observer.observe(bedroomRow);
		return () => observer.disconnect();
	});
	const categories = $derived(
		CATEGORY_OFFSETS.map(([label, offset]) => ({
			label,
			score: oneDecimal((stay.rating ?? 0) + offset),
			width: Math.min(100, (((stay.rating ?? 0) + offset) / 5) * 100)
		}))
	);
	const houseRules = $derived([
		{ icon: 'checkin', text: 'Check-in after 4:00 PM' },
		{ icon: 'checkout', text: 'Checkout before 11:00 AM' },
		{
			icon: 'moon',
			text: `Minimum stay: ${stay.minimumNights} ${stay.minimumNights === 1 ? 'night' : 'nights'}`
		},
		{ icon: 'quiet', text: 'Quiet hours: 10:00 PM to 8:00 AM' },
		{ icon: 'guests', text: `${stay.guests} guests maximum` },
		{ icon: 'pets', text: petsAllowed ? 'Pets allowed' : 'No pets' }
	]);

	const saved = $derived(isSaved(stay.id));
	let burstId = $state(0);
	let shareNote = $state('');
	let start = $state<Date | null>(null);
	let end = $state<Date | null>(null);
	let guests = $state({ adults: 1, children: 0, infants: 0, pets: 0 });
	let booked = $state<BookedRange[]>([]);
	let datesOpen = $state(false);

	function showBooked(ranges: BookedRange[]) {
		booked = ranges;
		({ start, end } = defaultSelection({ start, end }, new Date(), ranges, stay.minimumNights));
	}

	$effect(() => {
		const listingId = stay.id;
		let stale = false;
		booked = [];
		untrack(() => loadBooked(listingId))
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

	let tourOpen = $state(false);
	let viewerIndex = $state(-1);
	let amenitiesOpen = $state(false);
	let aboutOpen = $state(false);
	let reviewsOpen = $state(false);
	let rulesOpen = $state(false);

	let slide = $state(1);

	const nights = $derived(
		start && end ? Math.round((end.getTime() - start.getTime()) / MS_PER_NIGHT) : 0
	);
	const nightly = $derived(nightlyPrice(stay));
	const was = $derived(nightlyWas(stay));
	const hasPrice = $derived(stay.total !== null);
	const hasRating = $derived(stay.rating !== null && stay.reviewCount > 0);
	const subtotal = $derived(nightly * nights);
	const memberSavings = $derived(was > 0 ? (was - nightly) * nights : 0);
	const isoDay = (day: Date) =>
		`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
	let reserveHint = $state('');

	async function reserve(event?: Event) {
		event?.preventDefault();
		if (!start || !end) {
			reserveHint = 'Add your dates to continue.';
			if (window.matchMedia(PHONE_QUERY).matches) datesOpen = true;
			else document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
			return;
		}
		reserveHint = '';
		try {
			if (!(await requireAccount())) return;
		} catch {
			reserveHint = 'We could not reach the server. Check your connection and try again.';
			return;
		}
		const params = new URLSearchParams({
			listing: stay.id,
			start: isoDay(start),
			end: isoDay(end),
			guests: String(guests.adults + guests.children)
		});
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(`${resolve('/checkout')}?${params.toString()}`);
	}
	const dateSummary = $derived(
		start && end ? `${formatShort(start)} – ${formatShort(end)}` : 'Add dates'
	);

	function formatShort(day: Date) {
		return day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
	}

	function trackSlide(event: Event & { currentTarget: HTMLElement }) {
		const strip = event.currentTarget;
		slide = Math.round(strip.scrollLeft / strip.clientWidth) + 1;
	}

	const PHONE_QUERY = '(max-width: 720px)';

	function openPhoto(index: number) {
		if (window.matchMedia(PHONE_QUERY).matches) tourOpen = true;
		else viewerIndex = index;
	}

	function goBack() {
		if (window.history.length > 1) window.history.back();
		else window.location.assign('/');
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
</svelte:head>

<div class="page">
	<SiteBar hideOnMobile back />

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

	{#snippet backButton()}
		<button class="round" type="button" aria-label="Back" onclick={goBack}>
			<Icon name="back" size={20} />
		</button>
	{/snippet}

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

		<section id="photos" class="gallery-wrap" aria-label="Photos">
			<div class="gallery" onscroll={trackSlide}>
				{#each stay.photos as photo, index (photo)}
					<button
						class="photo-btn"
						type="button"
						aria-label="Open photo {index + 1} of {stay.photos.length}"
						onclick={() => {
							openPhoto(index);
						}}
					>
						<img
							class="photo"
							src={photo}
							alt="{stay.title} photo {index + 1}"
							loading={index < 3 ? 'eager' : 'lazy'}
						/>
					</button>
				{/each}
			</div>
			<span class="counter">{slide} / {stay.photos.length}</span>
			<div class="float">
				{@render backButton()}
				<div class="topbar-right">{@render roundActions()}</div>
			</div>
			<button class="show-all glass" type="button" onclick={() => (tourOpen = true)}>
				<Icon name="grid" size="lh" />
				Show all photos
			</button>
		</section>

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
									<strong>{stay.badge}</strong>
								</span>
							{/if}
							<span class="stat">
								<strong>{stay.reviewCount}</strong>
								<span class="stat-label">Reviews</span>
							</span>
						</a>
					{/if}
					{#if stay.badge}
						<a class="favorite" href="#reviews">
							<span class="fav-score">{oneDecimal(stay.rating)}</span>
							<span class="fav-label">
								<strong>{stay.badge}</strong>
								<span class="muted-line">One of the most loved stays on Better Guests</span>
							</span>
							<span class="fav-count">
								<strong>{stay.reviewCount}</strong>
								<span class="muted-line">Reviews</span>
							</span>
						</a>
					{/if}
					{#if hasRating}
						<a class="rating-line" href="#reviews">
							<Icon name="star" size={16} filled />
							<strong>{oneDecimal(stay.rating)}</strong>
							<span class="dot-sep">·</span>
							<span class="underline">{stay.reviewCount} reviews</span>
						</a>
					{/if}
				</section>
				<hr />

				<ul class="highlights">
					<li>
						<span class="hl-icon"><Stamp size={26} color="var(--bg-verified-ink)" /></span>
						<span class="hl-text">
							<strong>Verified host</strong>
							<span class="muted-line">Identity checked by Better Guests.</span>
						</span>
					</li>
					{#if stay.host.replies}
						<li>
							<span class="hl-icon"><Icon name="chat" size={26} /></span>
							<span class="hl-text">
								<strong>Quick replies</strong>
								<span class="muted-line">Host {stay.host.replies}.</span>
							</span>
						</li>
					{/if}
				</ul>
				<hr />

				<a class="host" href={hostHref} aria-label="View {stay.host.name}’s profile">
					<Avatar name={stay.host.name} />
					<span class="host-text">
						<span class="host-name">Hosted by {stay.host.name}</span>
						<span class="muted-line">Hosting since {stay.host.since}</span>
					</span>
				</a>
				<hr />

				<section class="priority" aria-label="Money back and house rules">
					<article class="pcard money">
						<h2 class="serif">Earn up to ${MAX_MONEY_BACK} back</h2>
						<p class="pcard-copy">
							Optional tasks during your stay. Take a photo of each task, and ${BUNDLE_AMOUNT} goes back
							to your card for every finished bundle.
						</p>
						<ul class="bundles">
							{#each BUNDLES as bundle (bundle.name)}
								<li>
									<span class="bundle-head">
										<span>{bundle.name}</span>
										<span class="bundle-amount">${BUNDLE_AMOUNT}</span>
									</span>
									<span class="bundle-tasks">
										{#each bundle.tasks as task (task.label)}
											<span class="bundle-task">
												<img
													src="/icons/{task.image}.webp"
													alt=""
													width="24"
													height="24"
													loading="lazy"
												/>
												{task.label}
											</span>
										{/each}
									</span>
								</li>
							{/each}
						</ul>
						<Button
							variant="secondary"
							size="md"
							fullWidth
							onclick={() => {
								openHowItWorks('cashback');
							}}
						>
							How money back works
						</Button>
					</article>
					<article class="pcard">
						<h2 class="serif">House rules</h2>
						<ul class="rules">
							{#each houseRules.slice(0, 4) as rule (rule.text)}
								<li><Icon name={rule.icon} size={20} />{rule.text}</li>
							{/each}
						</ul>
						<Button variant="secondary" size="md" fullWidth onclick={() => (rulesOpen = true)}>
							Show more
						</Button>
					</article>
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

				<section class="block" aria-labelledby="sleep-title">
					<h2 id="sleep-title" class="serif">Where you’ll sleep</h2>
					<div class="bedrooms-frame">
						<ul
							class="bedrooms"
							bind:this={bedroomRow}
							use:dragScroll
							onscroll={updateBedroomsMore}
						>
							{#each bedroomCards as room (room.name)}
								<li class="bedroom-item">
									<button
										type="button"
										class="bedroom"
										aria-label="{room.name}, {room.beds}. View photos"
										onclick={() => openBedroom(room.photoIndex)}
									>
										<Icon name="bed" size={26} />
										<span class="bedroom-name">{room.name}</span>
										<span class="muted-line">{room.beds}</span>
									</button>
								</li>
							{/each}
						</ul>
						{#if bedroomsMore}
							<button
								type="button"
								class="bedrooms-next"
								aria-label="Next bedrooms"
								onclick={scrollBedrooms}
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
							<li><Icon name={amenityIcon(amenity)} />{amenity}</li>
						{/each}
					</ul>
					{#if stay.amenities.length > VISIBLE_AMENITIES}
						<div>
							<Button variant="secondary" size="md" onclick={() => (amenitiesOpen = true)}>
								Show all {stay.amenities.length} amenities
							</Button>
						</div>
					{/if}
				</section>
				<hr />

				<section id="location" class="block" aria-labelledby="where-title">
					<h2 id="where-title" class="serif">Where you’ll be</h2>
					<span class="muted-line">
						{stay.location}. The exact address is in your guestbook once you’re verified and booked.
					</span>
					{#key stay.id}
						<StayMap
							expandHref="/map/{stay.id}"
							lat={stay.lat}
							lon={stay.lon}
							label="Approximate area of {stay.title}"
						/>
					{/key}
				</section>
				<hr />

				{#if hasRating}
					<section id="reviews" class="block" aria-labelledby="reviews-title">
						<h2 id="reviews-title" class="serif reviews-title">
							<Icon name="star" size={28} filled />
							{oneDecimal(stay.rating)} · {stay.reviewCount} reviews
						</h2>
						<ul class="categories">
							{#each categories as category (category.label)}
								<li>
									<span class="cat-label">{category.label}</span>
									<span class="cat-bar" aria-hidden="true">
										<span class="cat-fill" style:width="{category.width}%"></span>
									</span>
									<span class="cat-score">{category.score}</span>
								</li>
							{/each}
						</ul>
						<ul class="reviews">
							{#each stay.reviews.slice(0, VISIBLE_REVIEWS) as review (review.name)}
								<li class="review">
									<div class="review-head">
										<Avatar name={review.name} size="sm" />
										<span class="review-who">
											<strong>{review.name}</strong>
											<span class="muted-line">{review.from} · {review.date}</span>
										</span>
									</div>
									<p>{review.text}</p>
								</li>
							{/each}
						</ul>
						<div>
							<Button variant="secondary" size="md" onclick={() => (reviewsOpen = true)}>
								Show all {stay.reviewCount} reviews
							</Button>
						</div>
					</section>
					<hr />
				{/if}

				<section class="block host-card" aria-labelledby="host-title">
					<h2 id="host-title" class="serif">Meet your host</h2>
					<div class="host-panel">
						<a class="host-id" href={hostHref}>
							<Avatar name={stay.host.name} size="lg" />
							<span class="host-id-text">
								<strong>{stay.host.name}</strong>
								<span class="muted-line">Hosting since {stay.host.since}</span>
								<span class="verified">
									<Stamp size={16} color="var(--bg-verified-ink)" />
									Verified host
								</span>
							</span>
						</a>
						<div class="host-copy">
							<strong>Host details</strong>
							{#if stay.host.replies}
								<span class="muted-line"
									>Response time: {stay.host.replies.replace('replies ', '')}.</span
								>
							{/if}
							<Button href={hostHref} variant="secondary" size="md">View profile</Button>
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
								<li><Icon name="key" size={20} />Self check-in with a code</li>
								<li><Icon name="idscan" size={20} />ID required for guests</li>
								<li><Icon name="check" size={20} />Smoke alarm</li>
							</ul>
						</div>
						<div class="know-col">
							<strong>Money back</strong>
							<ul>
								<li><Icon name="coin" size={20} />Up to $150 back, capped at 25% of your stay</li>
								<li><Icon name="check" size={20} />Optional, no penalty</li>
								<li><Icon name="cal" size={20} />Send photos within 24 hours of checkout</li>
							</ul>
							<Button href={resolve('/[slug]', { slug: 'task-policy' })} variant="ghost" size="md">
								{#snippet trailing()}<Icon name="chevron" size={16} />{/snippet}
								Task policy
							</Button>
						</div>
					</div>
				</section>
				<hr />
				<a class="report" href={resolve('/[slug]', { slug: 'help' })}>Report this listing</a>
			</div>

			<aside id="booking" class="booking" aria-label="Book this stay">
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

				<form class="book-form" onsubmit={reserve}>
					<BookingFields
						bind:start
						bind:end
						bind:guests
						maxGuests={stay.guests}
						{petsAllowed}
						{booked}
					/>
					<Button type="submit" variant="accent" fullWidth>Request to book</Button>
					{#if reserveHint}<p class="reserve-hint" role="alert">{reserveHint}</p>{/if}
				</form>

				{#if nights}
					<dl class="breakdown">
						<div>
							<dt>{formatUsd(nightly)} × {nights} night{nights === 1 ? '' : 's'}</dt>
							<dd>{formatUsd(subtotal)}</dd>
						</div>
						{#if memberSavings > 0}
							<div class="save-row">
								<dt>Member savings</dt>
								<dd>You save {formatUsd(memberSavings)}</dd>
							</div>
						{/if}
						<div class="total">
							<dt>Total before taxes</dt>
							<dd>{formatUsd(subtotal)}</dd>
						</div>
					</dl>
				{/if}

				<span class="center muted-line">
					Already a member? <a
						href={resolve('/sign-in/[...rest]', { rest: '' })}
						onclick={openAuthFromLink}>Log in</a
					>
				</span>
				<hr />
				<div class="assurance">
					<Stamp size={22} color="var(--bg-verified-ink)" />
					<span>
						Verified guests book this home instantly. Verification takes about two minutes and is
						shared only with hosts you book.
					</span>
				</div>
			</aside>
		</div>
	</main>

	<div class="reserve-bar">
		<button type="button" class="reserve-text" onclick={() => (datesOpen = true)}>
			{#if nights}
				<span>
					{#if was > 0}<s class="was-total">{formatUsd(was * nights)}</s>{/if}
					<strong>{formatUsd(subtotal)}</strong>
				</span>
				<span class="muted-line">for {nights} night{nights === 1 ? '' : 's'} · {dateSummary}</span>
			{:else}
				<span><strong>{formatUsd(nightly)}</strong> night</span>
				<span class="muted-line">{dateSummary}</span>
			{/if}
		</button>
		<Button onclick={reserve} variant="accent" size="md">Reserve</Button>
	</div>
</div>

<PhotoTour sections={tourSections} name={stay.title} bind:tourOpen bind:viewerIndex />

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

{#if hasRating}
	<Modal bind:open={reviewsOpen} title="{oneDecimal(stay.rating)} · {stay.reviewCount} reviews">
		<ul class="reviews stacked">
			{#each stay.reviews as review (review.name)}
				<li class="review">
					<div class="review-head">
						<Avatar name={review.name} size="sm" />
						<span class="review-who">
							<strong>{review.name}</strong>
							<span class="muted-line">{review.from} · {review.date}</span>
						</span>
					</div>
					<p>{review.text}</p>
				</li>
			{/each}
		</ul>
	</Modal>
{/if}

<Modal bind:open={datesOpen} title="Select dates">
	<div class="dates-sheet">
		<RangeCalendar bind:start bind:end {booked} stacked />
	</div>
	<div class="dates-foot">
		<Button
			variant="ghost"
			size="md"
			onclick={() => {
				start = null;
				end = null;
			}}
		>
			Clear dates
		</Button>
		<Button size="md" onclick={() => (datesOpen = false)}>Done</Button>
	</div>
</Modal>

<Modal bind:open={rulesOpen} title="House rules">
	<ul class="amenity-list">
		{#each houseRules as rule (rule.text)}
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

	.page :global(.bg-button.accent) {
		position: relative;
		overflow: hidden;
		border: 1px solid rgba(255, 214, 186, 0.28);
		outline: 2px dashed rgba(255, 232, 210, 0.75);
		outline-offset: -5px;
		background: radial-gradient(
			120% 160% at 30% 0%,
			#f0701f 0%,
			var(--bg-accent) 55%,
			#c74a08 100%
		);
		box-shadow:
			inset 0 1px 0 rgba(255, 226, 205, 0.4),
			inset 0 -2px 6px rgba(90, 30, 0, 0.35),
			0 2px 4px rgba(0, 0, 0, 0.18);
	}
	.page :global(.bg-button.accent) {
		transition:
			opacity var(--bg-hover-time) var(--bg-hover-ease),
			translate var(--bg-hover-time) var(--bg-hover-ease);
	}
	@media (hover: hover) {
		.page :global(.bg-button.accent:not(:disabled):not([aria-disabled]):hover) {
			background: radial-gradient(
				120% 160% at 30% 0%,
				#f0701f 0%,
				var(--bg-accent) 55%,
				#c74a08 100%
			);
			opacity: 0.9;
		}
	}
	.page :global(.bg-button.accent)::before {
		content: '';
		position: absolute;
		inset: 0;
		background-image: url('/leather-grain.jpg');
		background-size: 220px 220px;
		mix-blend-mode: overlay;
		opacity: 0.22;
		pointer-events: none;
	}
	.page {
		--bg-on-accent: #ffffff;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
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

	.underline {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.glass {
		border: 1px solid rgba(255, 255, 255, 0.14);
		background: rgba(31, 27, 22, 0.42);
		backdrop-filter: blur(22px) saturate(1.4);
		-webkit-backdrop-filter: blur(22px) saturate(1.4);
		color: #faf8f3;
	}

	.main {
		display: flex;
		flex-direction: column;
		gap: 32px;
		box-sizing: border-box;
		width: 100%;
		max-width: none;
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
		font-size: clamp(40px, 4.6vw, 64px);
		line-height: 0.95;
	}

	.round {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		padding: 0;
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: var(--bg-radius-pill);
		background: rgba(31, 27, 22, 0.42);
		backdrop-filter: blur(22px) saturate(1.4);
		-webkit-backdrop-filter: blur(22px) saturate(1.4);
		box-shadow: var(--shadow-2, var(--bg-shadow-raised));
		color: #faf8f3;
		cursor: pointer;
		user-select: none;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.round:hover {
		background: rgba(31, 27, 22, 0.6);
	}
	.round:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.float {
		display: none;
	}
	.topbar-right {
		display: flex;
		gap: 10px;
	}
	.tools {
		display: flex;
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

	.gallery-wrap {
		position: relative;
	}
	.gallery {
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) repeat(2, minmax(0, 1fr));
		grid-template-rows: repeat(2, minmax(0, 1fr));
		gap: 8px;
		height: clamp(300px, 34vw, 440px);
		overflow: hidden;
		border-radius: var(--bg-radius-card);
	}
	.photo-btn {
		display: block;
		min-width: 0;
		min-height: 0;
		padding: 0;
		overflow: hidden;
		border: 0;
		background: var(--bg-sunken);
		cursor: pointer;
	}
	.photo-btn:first-child {
		grid-row: span 2;
	}
	.photo-btn:nth-child(n + 6) {
		display: none;
	}
	.photo-btn:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.photo {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform var(--bg-card-time) var(--bg-card-ease);
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.photo-btn:hover .photo {
			transform: scale(1.03);
		}
	}
	.counter {
		display: none;
	}
	.show-all {
		position: absolute;
		right: 16px;
		bottom: 16px;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 40px;
		padding: 0 18px;
		border-radius: var(--bg-radius-pill);
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
		user-select: none;
		white-space: nowrap;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.show-all:hover {
		background: rgba(31, 27, 22, 0.6);
	}
	.show-all:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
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
		font-size: 32px;
		font-weight: 400;
		line-height: 1.1;
	}
	.facts-line {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 16px;
	}
	.rating-line {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		width: fit-content;
		font-size: 15px;
		text-decoration: none;
	}
	.dot-sep {
		color: var(--bg-ink-3);
	}

	.host {
		display: flex;
		align-items: center;
		gap: 16px;
		width: fit-content;
		max-width: 100%;
		border-radius: var(--bg-radius-card);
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
	.verified {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		width: fit-content;
		height: 30px;
		padding: 0 12px 0 9px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
		font-size: 13px;
		font-weight: 500;
		user-select: none;
	}

	.highlights {
		display: flex;
		flex-direction: column;
		gap: 24px;
	}
	.highlights li {
		display: flex;
		align-items: flex-start;
		gap: 20px;
	}
	.hl-icon {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 28px;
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
	}
	.bedrooms {
		display: flex;
		gap: 12px;
		--shadow-room: 40px;
		margin: calc(-1 * var(--shadow-room));
		padding: var(--shadow-room);
		scroll-padding-inline: var(--shadow-room);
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
		padding: 20px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-photo);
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
	.bedrooms-next {
		position: absolute;
		top: 50%;
		right: 0;
		z-index: 1;
		display: flex;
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
	.bedrooms-next:hover {
		background: var(--bg-sunken);
	}
	.bedrooms-next:focus-visible {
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
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 16px 32px;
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

	.reviews-title {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	#reviews {
		gap: 32px;
	}
	.categories {
		padding-bottom: 32px;
		border-bottom: 1px solid var(--bg-hairline);
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 16px 48px;
	}
	.categories li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 96px 32px;
		align-items: center;
		gap: 12px;
		font-size: 15px;
	}
	.cat-bar {
		height: 4px;
		overflow: hidden;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-clear);
	}
	.cat-fill {
		display: block;
		height: 100%;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ink);
	}
	.cat-score {
		font-size: 14px;
		font-weight: 500;
		text-align: right;
	}
	.reviews {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
		gap: 32px 48px;
	}
	.reviews.stacked {
		grid-template-columns: minmax(0, 1fr);
	}
	.review {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.review p {
		margin: 0;
		font-size: 16px;
		line-height: 1.55;
	}
	.review-head {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.review-who {
		display: flex;
		flex-direction: column;
	}

	.host-panel {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 40px;
		padding: 32px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	.host-id {
		display: flex;
		align-items: center;
		gap: 24px;
		text-decoration: none;
	}
	.host-id-text {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}
	.host-copy {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
	}

	.priority {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
		gap: 16px;
	}
	.pcard {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 28px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	.pcard h2 {
		font-size: 30px;
	}
	.pcard-copy {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.5;
	}
	.bundles,
	.rules {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
		padding: 0;
		font-size: 15px;
		list-style: none;
	}
	.bundles li {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 12px 16px;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
	}
	.bundle-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.bundle-tasks {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 14px;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.bundle-task img {
		width: 24px;
		height: 24px;
		object-fit: contain;
	}
	.bundle-task {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.bundle-amount {
		color: var(--bg-verified-ink);
		font-weight: 600;
	}
	.rules li {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.pcard :global(.bg-button) {
		margin-top: auto;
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

	.booking {
		position: sticky;
		top: 96px;
		z-index: 2;
		display: flex;
		flex: 0 0 clamp(300px, 36%, 420px);
		flex-direction: column;
		gap: 18px;
		box-sizing: border-box;
		min-width: 0;
		padding: clamp(20px, 3vw, 28px);
		border-radius: var(--bg-radius-card);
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
	.reserve-hint {
		margin: 0;
		color: var(--bg-error);
		font-size: 13px;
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
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 20px;
		max-width: 560px;
		margin-top: 12px;
		padding: 16px 24px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-card);
		text-decoration: none;
		transition: border-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.favorite:hover {
		border-color: var(--bg-secondary-border-hover);
	}
	.fav-score {
		font-family: var(--bg-serif);
		font-size: 36px;
		letter-spacing: -0.03em;
		line-height: 1;
	}
	.fav-label,
	.fav-count {
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: 16px;
	}
	.fav-count {
		align-items: center;
		padding-left: 20px;
		border-left: 1px solid var(--bg-hairline);
	}
	.was-total {
		margin-right: 6px;
		color: var(--bg-ink-3);
	}
	.report {
		display: inline-flex;
		align-items: center;
		width: fit-content;
		color: var(--bg-ink-2);
		font-size: 14px;
		text-decoration: underline;
		text-underline-offset: 3px;
		user-select: none;
	}
	.report:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}

	.reserve-bar {
		display: none;
	}
	.dates-sheet {
		display: flex;
		flex-direction: column;
		height: 64dvh;
	}
	.dates-foot {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding-top: 16px;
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
			padding-bottom: 120px;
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
		}
		.reserve-text {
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
			padding: 24px;
		}
		.price {
			font-size: 40px;
		}
	}

	@media (max-width: 720px) {
		.report {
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
		.report:hover {
			background: color-mix(in srgb, var(--bg-error) 12%, transparent);
		}
		.report:focus-visible {
			outline-color: var(--bg-error);
		}
		.booking {
			display: none;
		}
		.block > :global(.bg-button.secondary),
		.block > div > :global(.bg-button.secondary) {
			display: flex;
			width: 100%;
		}
		.know-col {
			align-items: flex-start;
		}
		.gallery-wrap {
			order: 1;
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
		.favorite,
		.rating-line {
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
		.badge-stat strong {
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
		.tools {
			display: none;
		}
		h1 {
			font-size: 30px;
			line-height: 1.05;
			text-wrap: balance;
		}
		.float {
			position: absolute;
			top: calc(12px + env(safe-area-inset-top));
			right: 16px;
			left: 16px;
			z-index: 2;
			display: flex;
			align-items: center;
			justify-content: space-between;
		}
		.main {
			gap: 16px;
			padding-top: 0;
			padding-bottom: 120px;
		}
		.gallery-wrap {
			margin: 0 calc(-1 * var(--bg-page-x));
		}
		.gallery {
			display: flex;
			height: auto;
			overflow-x: auto;
			border-radius: 0;
			scroll-snap-type: x mandatory;
			scrollbar-width: none;
		}
		.photo-btn,
		.photo-btn:nth-child(n + 6) {
			display: block;
			flex: 0 0 100%;
			aspect-ratio: 4 / 3;
			scroll-snap-align: start;
		}
		.photo-btn:first-child {
			grid-row: auto;
		}
		.counter {
			position: absolute;
			right: 16px;
			bottom: 64px;
			display: block;
			padding: 6px 12px;
			border-radius: var(--bg-radius-pill);
			background: rgba(21, 18, 15, 0.7);
			color: #faf8f3;
			font-size: 13px;
			font-weight: 500;
			pointer-events: none;
		}
		.show-all {
			display: none;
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
			gap: 16px;
			padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
			border-top: 1px solid var(--bg-hairline);
			background: var(--bg-ground);
		}
		.reserve-text {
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
