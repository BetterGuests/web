<script lang="ts">
	import { resolve } from '$app/paths';
	import { getListingReviews } from '#lib/api/reviews.ts';
	import GuestsToReview from '#lib/components/GuestsToReview.svelte';
	import HostListingWidget from '#lib/components/HostListingWidget.svelte';
	import HostNeeds from '#lib/components/HostNeeds.svelte';
	import HostStats from '#lib/components/HostStats.svelte';
	import PmsPrompt from '#lib/components/PmsPrompt.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { localDay, todayBoard } from '#lib/stays/hostDashboard.ts';
	import { getHostHub } from '#lib/stays/hostHub.ts';
	import { forListing, listingStats, overallRating } from '#lib/stays/listingStats.ts';
	import type { ListingReviews } from '#lib/trips/types.ts';

	const hub = getHostHub();
	const today = localDay(new Date());
	const UNKNOWN = '–';

	let reviews = $state.raw<Record<string, ListingReviews>>({});

	const requests = $derived(todayBoard(hub.bookings, today).requests);
	const total = $derived(listingStats(hub.bookings, today));
	const rating = $derived(overallRating(Object.values(reviews)));
	const currency = $derived(total.currency);
	const stats = $derived([
		{ label: 'Nights booked ahead', value: String(total.nightsAhead) },
		{ label: 'Upcoming stays', value: String(total.upcoming) },
		{ label: 'Requests waiting', value: String(total.requests) },
		{
			label: 'Guest rating',
			value: rating.count ? `${rating.average.toFixed(1)} (${rating.count})` : UNKNOWN
		}
	]);

	$effect(() => {
		const ids = hub.listings.map((listing) => listing.id);
		let current = true;
		for (const id of ids) {
			getListingReviews(id).then(
				(found) => {
					if (current) reviews = { ...reviews, [id]: found };
				},
				() => undefined
			);
		}
		return () => {
			current = false;
		};
	});
</script>

<svelte:head>
	<title>Hosting · Better Guests</title>
</svelte:head>

<h1 class="bg-visually-hidden">Hosting</h1>
<PmsPrompt showPrompt={hub.listings.length === 0} onimported={() => void hub.refresh()} />
{#if hub.listings.length > 0}
	<HostStats revenueCents={total.revenueCents} {currency} {stats} />
{/if}
<HostNeeds {requests} />
<div class="todo">
	<GuestsToReview />
</div>
{#if hub.listings.length > 0}
	<ul class="listings">
		{#each hub.listings as listing (listing.id)}
			<li>
				<HostListingWidget
					{listing}
					stats={listingStats(forListing(hub.bookings, listing.id), today)}
					reviews={reviews[listing.id] ?? null}
				/>
			</li>
		{/each}
	</ul>
	<p class="links">
		<a href={resolve('/hosting/new')}>Create listing</a>
	</p>
{:else}
	<ProfileEmpty
		image="/icons/house.webp"
		minHeight="360px"
		title="No listings yet"
		actionLabel="Create listing"
		href={resolve('/hosting/new')}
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
	.todo {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
		align-items: start;
		gap: 16px;
	}
	.todo:not(:has(*)) {
		display: none;
	}
	.listings {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
		gap: 16px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.links {
		display: flex;
		gap: 20px;
		margin: 0;
		font-size: 15px;
	}
	.links a {
		color: var(--bg-ink-2);
	}
</style>
