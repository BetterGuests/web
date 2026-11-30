<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import GuestsToReview from '#lib/components/GuestsToReview.svelte';
	import HostStayRow from '#lib/components/HostStayRow.svelte';
	import HostTimeline from '#lib/components/HostTimeline.svelte';
	import HostWeek from '#lib/components/HostWeek.svelte';
	import PhotosWaitingCard from '#lib/components/PhotosWaitingCard.svelte';
	import PmsPrompt from '#lib/components/PmsPrompt.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { localDay, todayBoard } from '#lib/stays/hostDashboard.ts';
	import { getHostHub } from '#lib/stays/hostHub.ts';
	import { hostTimeline } from '#lib/stays/timeline.ts';

	const hub = getHostHub();
	const today = localDay(new Date());
	const phone = new MediaQuery('max-width: 719px');

	const requests = $derived(todayBoard(hub.bookings, today).requests);
	const timeline = $derived(hostTimeline(hub.listings, hub.bookings, today));
</script>

<svelte:head>
	<title>Overview · Hosting · Better Guests</title>
</svelte:head>

<h1 class="bg-visually-hidden">Overview</h1>
<PhotosWaitingCard />
<GuestsToReview />
<PmsPrompt showPrompt={hub.listings.length === 0} onimported={() => void hub.refresh()} />
{#if requests.length > 0}
	<HostStayRow title="Waiting for your answer" stays={requests} />
{/if}
{#if timeline.rows.length > 0 && phone.current}
	<HostWeek {timeline} blocks={hub.blocks} {today} />
{:else if timeline.rows.length > 0}
	<HostTimeline {timeline} blocks={hub.blocks} {today} />
{:else}
	<ProfileEmpty
		image="/icons/guests.png"
		title="Nothing booked yet"
		message="Publish a listing and its arrivals will show up here."
	/>
{/if}

<style>
	.bg-visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
