<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import type { BookingDetail } from '#lib/api/bookings.ts';
	import { getCalendarSync } from '#lib/api/calendars.ts';
	import { listHostBookings, listHostListings } from '#lib/api/hosting.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import GuestsToReview from '#lib/components/GuestsToReview.svelte';
	import HostStayRow from '#lib/components/HostStayRow.svelte';
	import HostTimeline from '#lib/components/HostTimeline.svelte';
	import HostWeek from '#lib/components/HostWeek.svelte';
	import PhotosWaitingCard from '#lib/components/PhotosWaitingCard.svelte';
	import PmsPrompt from '#lib/components/PmsPrompt.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import type { BlockedDates } from '#lib/stays/calendarSync.ts';
	import { localDay, todayBoard } from '#lib/stays/hostDashboard.ts';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import { hostTimeline } from '#lib/stays/timeline.ts';

	type Phase = 'loading' | 'ready' | 'error';

	const today = localDay(new Date());
	const phone = new MediaQuery('max-width: 719px');

	let phase = $state<Phase>('loading');
	let bookings = $state<BookingDetail[]>([]);
	let listings = $state<HostListing[]>([]);
	let blocks = $state<Record<string, BlockedDates[]>>({});
	let failure = $state<unknown>(null);

	const requests = $derived(todayBoard(bookings, today).requests);
	const timeline = $derived(hostTimeline(listings, bookings, today));

	async function loadBlocks(places: readonly HostListing[]) {
		await Promise.all(
			places.map(async (place) => {
				try {
					blocks[place.id] = (await getCalendarSync(place.id)).blocks;
				} catch {
					return;
				}
			})
		);
	}

	async function fetchBoard() {
		const [places, stays] = await Promise.all([listHostListings(), listHostBookings()]);
		listings = places;
		bookings = stays;
		void loadBlocks(places);
	}

	async function load() {
		phase = 'loading';
		try {
			await fetchBoard();
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	async function refreshQuietly() {
		try {
			await fetchBoard();
		} catch {
			return;
		}
	}

	onMount(() => {
		void load();
		return subscribeRealtime((frame) => {
			if (frame.type === 'booking' || frame.type === 'ready') void refreshQuietly();
		});
	});
</script>

<DashboardPage title="Today">
	<PhotosWaitingCard />
	<GuestsToReview />
	<PmsPrompt showPrompt={phase === 'ready' && listings.length === 0} onimported={refreshQuietly} />
	{#if phase === 'loading'}
		<div class="bg-state-fill" aria-busy="true"><Skeleton height="320px" radius="22px" /></div>
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else}
		{#if requests.length > 0}
			<HostStayRow title="Waiting for your answer" stays={requests} />
		{/if}
		{#if timeline.rows.length > 0 && phone.current}
			<HostWeek {timeline} {blocks} {today} />
		{:else if timeline.rows.length > 0}
			<HostTimeline {timeline} {blocks} {today} />
		{:else}
			<ProfileEmpty
				image="/icons/guests.png"
				title="Nothing booked yet"
				message="Publish a listing and its arrivals will show up here."
			/>
		{/if}
	{/if}
</DashboardPage>
