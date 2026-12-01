<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listMyBookings, type BookingDetail } from '#lib/api/bookings.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { listPendingReviews } from '#lib/api/reviews.ts';
	import { Segmented, Skeleton } from '#lib/brand/index.ts';
	import CancelledTrips from '#lib/components/CancelledTrips.svelte';
	import TripMap from '#lib/components/TripMap.svelte';
	import TripRow from '#lib/components/TripRow.svelte';
	import { localDay } from '#lib/stays/hostDashboard.ts';
	import { isMappable, tripPlace, type TripSpot } from '#lib/trips/tripPlaces.svelte.ts';
	import { groupTrips, tripCardPath } from '#lib/trips/trips.ts';
	import type { PendingReview } from '#lib/trips/types.ts';
	import Footer from '#lib/components/Footer.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';

	const SKELETON_CARDS = [1, 2, 3];

	const TRIP_TABS = [
		{ value: 'upcoming', label: 'Upcoming' },
		{ value: 'past', label: 'Past' }
	];

	let tripsTab = $state('upcoming');

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let bookings = $state<BookingDetail[]>([]);
	let pending = $state<PendingReview[]>([]);
	const groups = $derived(groupTrips(bookings, localDay(new Date())));
	const upcomingCount = $derived(groups.now.length + groups.upcoming.length);
	const shownTrips = $derived(
		tripsTab === 'upcoming' ? [...groups.now, ...groups.upcoming] : groups.past
	);
	const spots = $derived(
		shownTrips.flatMap((trip): TripSpot[] => {
			const place = tripPlace(trip.listingId);
			if (!isMappable(place)) return [];
			return [
				{
					id: trip.id,
					...place,
					year: trip.startsOn.slice(0, 4),
					href: resolve(tripCardPath(trip) as '/')
				}
			];
		})
	);
	let focusedTrip = $state<string | null>(null);

	function focusTrip(tripId: string | null) {
		focusedTrip = tripId;
	}

	async function fetchTrips() {
		const [found, waiting] = await Promise.all([
			listMyBookings(),
			listPendingReviews().catch(() => [])
		]);
		bookings = found;
		pending = waiting;
		phase = 'ready';
	}

	let failure = $state<unknown>(null);

	async function load() {
		phase = 'loading';
		try {
			await fetchTrips();
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	onMount(() => {
		void load();
		return subscribeRealtime((frame) => {
			if (frame.type === 'booking' || frame.type === 'notification') {
				void fetchTrips().catch(() => undefined);
			}
		});
	});

	$effect(() => {
		const anchor = page.url.hash.slice(1);
		if (TRIP_TABS.some((tab) => tab.value === anchor)) tripsTab = anchor;
	});
</script>

<svelte:head>
	<title>Trips · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="shell">
	<SiteBar />
	<main class="trips-page">
		<div class="list-column">
			<header class="head">
				<h3 class="heading">Trips</h3>
				<Segmented
					label="Trips"
					options={TRIP_TABS}
					bind:value={tripsTab}
					mode="radio"
					fullWidth={false}
				/>
			</header>
			<div class="trips">
				{#if pending.length}
					<ul class="nudges" aria-label="Reviews to write">
						{#each pending as item (item.bookingId)}
							<li>
								<a href={resolve('/reviews/[bookingId]', { bookingId: item.bookingId })}>
									<strong
										>Review {item.role === 'guest' ? item.listingTitle : item.subjectName}</strong
									>
									{#if item.role !== 'guest'}<span>{item.listingTitle}</span>{/if}
								</a>
							</li>
						{/each}
					</ul>
				{/if}
				{#if phase === 'loading'}
					<div class="card-skeletons" aria-busy="true" aria-label="Loading trips">
						{#each SKELETON_CARDS as card (card)}
							<Skeleton height="138px" radius="var(--bg-radius-chip)" />
						{/each}
					</div>
				{:else if phase === 'error'}
					<ProblemScreen error={failure} onretry={load} />
				{:else if tripsTab === 'upcoming'}
					{#if upcomingCount === 0}
						<ProfileEmpty
							image="/icons/leather-suitcase.png"
							title="No upcoming trips"
							actionLabel="Find a stay"
							href="/"
						/>
					{:else}
						{#if groups.now.length}<TripRow
								title="Staying now"
								trips={groups.now}
								onfocus={focusTrip}
							/>{/if}
						{#if groups.upcoming.length}<TripRow
								label="Coming up"
								trips={groups.upcoming}
								onfocus={focusTrip}
							/>{/if}
					{/if}
				{:else if groups.past.length === 0}
					<ProfileEmpty image="/icons/leather-suitcase.png" title="No past trips" reserveAction />
				{:else}
					<TripRow label="Past stays" trips={groups.past} onfocus={focusTrip} />
				{/if}
				{#if phase === 'ready' && groups.cancelled.length}
					<CancelledTrips trips={groups.cancelled} />
				{/if}
			</div>
		</div>
		{#if phase === 'loading'}
			<div class="map-column" aria-hidden="true">
				<Skeleton height="100%" radius="var(--bg-radius-card)" />
			</div>
		{:else if phase === 'ready'}
			<aside class="map-column" aria-label="Trip map">
				<TripMap {spots} focused={focusedTrip} />
			</aside>
		{/if}
	</main>
	<div class="foot">
		<Footer />
	</div>
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.shell {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		min-height: 100dvh;
		overflow-x: clip;
	}
	.trips-page {
		box-sizing: border-box;
		display: grid;
		grid-template-columns: minmax(320px, 480px) minmax(0, 1fr);
		align-items: start;
		--site-bar-height: 80px;
		--page-top: 32px;
		gap: 48px;
		width: 100%;
		flex: 1 0 auto;
		padding: var(--page-top) var(--bg-page-x) 64px;
	}
	.card-skeletons {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.trips-page:not(:has(.map-column)) {
		grid-template-columns: minmax(0, 1fr);
	}
	.list-column {
		min-width: 0;
	}
	.map-column {
		position: sticky;
		top: calc(var(--site-bar-height) + var(--page-top));
		height: calc(100dvh - var(--site-bar-height) - 2 * var(--page-top));
		min-height: 420px;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		width: 100%;
		margin-bottom: 16px;
	}
	.heading {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
	.foot {
		box-sizing: border-box;
		width: 100%;
		padding: 0 var(--bg-page-x) 16px;
	}
	.trips {
		display: flex;
		flex-direction: column;
		gap: 20px;
		min-width: 0;
	}
	.nudges {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(300px, 82vw);
		justify-content: start;
		gap: 14px;
		margin: 0;
		padding: 4px 0 8px;
		margin-inline: calc(-1 * var(--gutter, var(--bg-page-x)));
		padding-inline: var(--gutter, var(--bg-page-x));
		scroll-padding-inline: var(--gutter, var(--bg-page-x));
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
	}
	.nudges a {
		display: flex;
		flex-direction: column;
		gap: 4px;
		box-sizing: border-box;
		height: 100%;
		padding: 16px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		text-decoration: none;
	}
	.nudges a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (max-width: 960px) {
		.trips-page {
			grid-template-columns: minmax(0, 1fr);
			gap: 24px;
		}
		.map-column {
			position: static;
			order: -1;
			height: 320px;
			min-height: 0;
		}
	}
	@media (max-width: 720px) {
		.foot {
			padding: 0;
		}
	}
</style>
