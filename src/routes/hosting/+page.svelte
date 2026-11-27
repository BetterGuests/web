<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import type { BookingDetail } from '#lib/api/bookings.ts';
	import { listHostBookings, listHostListings } from '#lib/api/hosting.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import GuestsToReview from '#lib/components/GuestsToReview.svelte';
	import PhotosWaitingCard from '#lib/components/PhotosWaitingCard.svelte';
	import PmsPrompt from '#lib/components/PmsPrompt.svelte';
	import HostStayRow from '#lib/components/HostStayRow.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { localDay, todayBoard } from '#lib/stays/hostDashboard.ts';

	type Phase = 'loading' | 'ready' | 'error';

	let phase = $state<Phase>('loading');
	let bookings = $state<BookingDetail[]>([]);

	const board = $derived(todayBoard(bookings, localDay(new Date())));
	const groups = $derived(
		[
			{ title: 'Waiting for your answer', stays: board.requests },
			{ title: 'Arriving today', stays: board.arriving },
			{ title: 'Staying now', stays: board.staying },
			{ title: 'Leaving today', stays: board.leaving },
			{ title: 'Coming up', stays: board.upcoming }
		].filter((group) => group.stays.length > 0)
	);

	let failure = $state<unknown>(null);
	let hasNoListings = $state(false);

	async function checkListings() {
		try {
			hasNoListings = (await listHostListings()).length === 0;
		} catch {
			return;
		}
	}

	async function load() {
		try {
			bookings = await listHostBookings();
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	async function refreshQuietly() {
		try {
			bookings = await listHostBookings();
		} catch {
			return;
		}
	}

	onMount(() => {
		void load();
		void checkListings();
		return subscribeRealtime((frame) => {
			if (frame.type === 'booking' || frame.type === 'ready') void refreshQuietly();
		});
	});
</script>

<DashboardPage title="Today">
	<PhotosWaitingCard />
	<GuestsToReview />
	<PmsPrompt showPrompt={hasNoListings} onimported={checkListings} />
	{#if phase === 'loading'}
		<div class="bg-state-fill" aria-busy="true"><Skeleton height="120px" radius="22px" /></div>
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else if groups.length === 0}
		<ProfileEmpty
			image="/icons/guests.png"
			title="Nothing booked yet"
			message="Requests, check-ins and check-outs will show up here."
		/>
	{:else}
		{#each groups as group (group.title)}
			<HostStayRow title={group.title} stays={group.stays} />
		{/each}
	{/if}
</DashboardPage>
