<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listMyBookings, type BookingDetail } from '#lib/api/bookings.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { listPendingReviews } from '#lib/api/reviews.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import TripRow from '#lib/components/TripRow.svelte';
	import { localDay } from '#lib/stays/hostDashboard.ts';
	import { groupTrips } from '#lib/trips/trips.ts';
	import type { PendingReview } from '#lib/trips/types.ts';
	import Footer from '#lib/components/Footer.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';

	const TRIP_TABS = [
		{ value: 'upcoming', label: 'Upcoming' },
		{ value: 'past', label: 'Past' }
	];

	let tripsTab = $state('upcoming');
	let tripsMenuOpen = $state(false);
	let tripsMenu = $state<HTMLDivElement>();
	const tripsLabel = $derived(TRIP_TABS.find((tab) => tab.value === tripsTab)?.label);

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let bookings = $state<BookingDetail[]>([]);
	let pending = $state<PendingReview[]>([]);
	const groups = $derived(groupTrips(bookings, localDay(new Date())));
	const upcomingCount = $derived(groups.now.length + groups.upcoming.length);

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

	function pickTrips(value: string) {
		tripsTab = value;
		tripsMenuOpen = false;
	}

	function closeTripsMenuOnOutside(event: PointerEvent) {
		if (tripsMenuOpen && tripsMenu && !tripsMenu.contains(event.target as Node)) {
			tripsMenuOpen = false;
		}
	}

	function closeTripsMenuOnEscape(event: KeyboardEvent) {
		if (event.key === 'Escape') tripsMenuOpen = false;
	}
</script>

<svelte:head>
	<title>Trips · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<svelte:window onpointerdown={closeTripsMenuOnOutside} onkeydown={closeTripsMenuOnEscape} />

<div class="shell">
	<SiteBar />
	<main class="trips-page">
		<header class="head">
			<h3 class="heading">Trips</h3>
			<div class="trips-menu" bind:this={tripsMenu}>
				<button
					type="button"
					class="trips-title"
					aria-haspopup="listbox"
					aria-expanded={tripsMenuOpen}
					onclick={() => {
						tripsMenuOpen = !tripsMenuOpen;
					}}
				>
					<span>{tripsLabel}</span>
					<span class="trips-caret" class:open={tripsMenuOpen} aria-hidden="true"></span>
				</button>
				{#if tripsMenuOpen}
					<ul class="trips-options" role="listbox" aria-label="Trips">
						{#each TRIP_TABS as tab (tab.value)}
							<li role="presentation">
								<button
									type="button"
									role="option"
									aria-selected={tab.value === tripsTab}
									class="trips-option"
									class:on={tab.value === tripsTab}
									onclick={() => {
										pickTrips(tab.value);
									}}
								>
									{tab.label}
									{#if tab.value === tripsTab}<Icon name="check" size={18} />{/if}
								</button>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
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
								<span>{item.role === 'guest' ? 'Your stay is finished' : item.listingTitle}</span>
							</a>
						</li>
					{/each}
				</ul>
			{/if}
			{#if phase === 'loading'}
				<div aria-busy="true"><Skeleton height="120px" radius="22px" /></div>
			{:else if phase === 'error'}
				<ProblemScreen error={failure} onretry={load} />
			{:else if tripsTab === 'upcoming'}
				{#if upcomingCount === 0}
					<ProfileEmpty
						minHeight="60vh"
						image="/icons/leather-suitcase.png"
						title="No upcoming trips"
						message="When you book a stay, your dates, door code and host live here."
						actionLabel="Find a stay"
						href="/"
					/>
				{:else}
					{#if groups.now.length}<TripRow title="Staying now" trips={groups.now} />{/if}
					{#if groups.upcoming.length}<TripRow title="Coming up" trips={groups.upcoming} />{/if}
				{/if}
			{:else if groups.past.length === 0}
				<ProfileEmpty
					minHeight="60vh"
					image="/icons/leather-suitcase.png"
					title="No past trips"
					message="Stays you have finished will be listed here."
					reserveAction
				/>
			{:else}
				<TripRow title="Past stays" trips={groups.past} />
			{/if}
		</div>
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
		overflow-x: clip;
	}
	.trips-page {
		box-sizing: border-box;
		width: 100%;
		padding: 32px var(--bg-page-x) 64px;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 4px;
		margin-bottom: 8px;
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
		padding: 4px 2px 8px;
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
		padding: 18px;
		border-radius: 22px;
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		text-decoration: none;
	}
	.nudges a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.trips-menu {
		position: relative;
	}
	.trips-title {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 6px 14px;
		border: 0;
		border-radius: 999px;
		background: none;
		color: var(--bg-ink-2);
		font: inherit;
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
		cursor: pointer;
		transition:
			color 150ms ease-out,
			background 150ms ease-out;
	}
	.trips-title:hover,
	.trips-title[aria-expanded='true'] {
		background: var(--bg-sunken);
		color: var(--bg-ink);
	}
	.trips-title:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.trips-caret {
		width: 8px;
		height: 8px;
		margin-top: -4px;
		border-right: 2px solid currentColor;
		border-bottom: 2px solid currentColor;
		transform: rotate(45deg);
		transition: transform 200ms ease-out;
	}
	.trips-caret.open {
		margin-top: 4px;
		transform: rotate(225deg);
	}
	.trips-options {
		position: absolute;
		top: calc(100% + 10px);
		left: 0;
		z-index: 20;
		box-sizing: border-box;
		min-width: 200px;
		margin: 0;
		padding: 8px;
		border-radius: 20px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		list-style: none;
	}
	.trips-option {
		display: flex;
		align-items: center;
		justify-content: space-between;
		box-sizing: border-box;
		width: 100%;
		padding: 12px 14px;
		border: 0;
		border-radius: 12px;
		background: none;
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		cursor: pointer;
	}
	.trips-option.on,
	.trips-option:hover {
		background: var(--bg-sunken);
	}
	.trips-option:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	@media (max-width: 720px) {
		.foot {
			padding: 0;
		}
	}
</style>
