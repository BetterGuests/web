<script lang="ts">
	import { resolve } from '$app/paths';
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
<PmsPrompt showPrompt={hub.listings.length === 0} onimported={() => void hub.refresh()} />
{#if requests.length > 0}
	<HostStayRow title="Booking requests" stays={requests} />
{/if}
<div class="todo">
	<PhotosWaitingCard />
	<GuestsToReview />
</div>
{#if timeline.rows.length > 0 && phone.current}
	<HostWeek {timeline} blocks={hub.blocks} {today} />
{:else if timeline.rows.length > 0}
	<HostTimeline {timeline} blocks={hub.blocks} {today} />
{:else if hub.listings.length === 0}
	<ProfileEmpty
		image="/icons/house.webp"
		minHeight="360px"
		title="No listings yet"
		message="Publish a listing and bookings will show up here."
		actionLabel="Create listing"
		href={resolve('/hosting/new')}
	/>
{:else}
	<ProfileEmpty
		image="/icons/guests.png"
		minHeight="360px"
		title="Nothing booked yet"
		message="Publish a listing and bookings will show up here."
		actionLabel="Manage listings"
		href={resolve('/hosting/listings')}
	/>
{/if}

<style>
	.todo {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
		align-items: start;
		gap: 16px;
	}
	.todo:not(:has(*)) {
		display: none;
	}
	.bg-visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
