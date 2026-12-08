<script lang="ts">
	import '#lib/brand/components/stay-row.css';
	import { page } from '$app/state';
	import { ListingCardSkeleton, Skeleton } from '#lib/brand/index.ts';
	import FormSkeleton from '#lib/components/FormSkeleton.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import BoostSkeleton from '#lib/components/skeletons/BoostSkeleton.svelte';
	import ConversationsSkeleton from '#lib/components/skeletons/ConversationsSkeleton.svelte';
	import HostListingsSkeleton from '#lib/components/skeletons/HostListingsSkeleton.svelte';
	import ListingStepSkeleton from '#lib/components/skeletons/ListingStepSkeleton.svelte';
	import NotificationsSkeleton from '#lib/components/skeletons/NotificationsSkeleton.svelte';
	import ProfileSkeleton from '#lib/components/skeletons/ProfileSkeleton.svelte';
	import ReservationSkeleton from '#lib/components/skeletons/ReservationSkeleton.svelte';
	import TripRowsSkeleton from '#lib/components/skeletons/TripRowsSkeleton.svelte';
	import TripStaySkeleton from '#lib/components/skeletons/TripStaySkeleton.svelte';

	const route = $derived(page.route.id ?? '');
	const step = $derived(/^\/hosting\/listings\/\[listingId\]\/(photos|price|publish)$/.exec(route));
</script>

<div class="gate-skeleton">
	{#if route === '/notifications'}
		<PageShell title="Notifications" narrow>
			<NotificationsSkeleton />
		</PageShell>
	{:else if route === '/trips/[id]/reservation'}
		<SiteBarSlot hideOnMobile back />
		<main class="reservation"><ReservationSkeleton /></main>
	{:else if route === '/hosting/listings'}
		<PageShell title="Your listings">
			<HostListingsSkeleton />
		</PageShell>
	{:else}
		<SiteBarSlot />
		{#if route === '/trips'}
			<main class="trips">
				<div class="column">
					<h3>Trips</h3>
					<TripRowsSkeleton />
				</div>
				<div class="map" aria-hidden="true">
					<Skeleton height="100%" radius="var(--bg-radius-card)" />
				</div>
			</main>
		{:else if route === '/trips/[id]'}
			<main class="trip"><TripStaySkeleton /></main>
		{:else if route === '/account'}
			<main class="profile"><ProfileSkeleton /></main>
		{:else if route === '/hosting/boost'}
			<main class="boost">
				<h1>Boost your listings</h1>
				<BoostSkeleton />
			</main>
		{:else if route.startsWith('/messages') || route.startsWith('/hosting/messages')}
			<main class="padded"><ConversationsSkeleton /></main>
		{:else if route === '/saved/[id]'}
			<main class="padded saved" role="status" aria-busy="true" aria-label="Loading wishlist">
				<Skeleton width="44px" height="44px" radius="999px" />
				<Skeleton width="220px" height="36px" radius="10px" />
				<div class="cards" aria-hidden="true">
					<ListingCardSkeleton />
					<ListingCardSkeleton />
				</div>
			</main>
		{:else if step}
			<main class="step">
				<ListingStepSkeleton step={step[1] as 'photos' | 'price' | 'publish'} />
			</main>
		{:else}
			<main class="padded"><FormSkeleton /></main>
		{/if}
	{/if}
</div>

<style>
	.reservation {
		box-sizing: border-box;
		width: 100%;
		max-width: calc(640px + 2 * var(--bg-page-x));
		margin-inline: auto;
		padding: 24px var(--bg-page-x) 96px;
	}
	main {
		box-sizing: border-box;
		width: 100%;
	}
	.padded {
		padding: 16px var(--bg-page-x) 64px;
	}
	.trips {
		display: grid;
		grid-template-columns: minmax(320px, 480px) minmax(0, 1fr);
		gap: 48px;
		padding: 32px var(--bg-page-x) 64px;
	}
	.column {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	h3 {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
	.map {
		height: calc(100dvh - 144px);
		min-height: 420px;
	}
	.trip {
		max-width: 440px;
		padding: 16px;
	}
	.profile {
		padding: 8px var(--bg-page-x) 64px;
	}
	.boost {
		display: flex;
		flex-direction: column;
		gap: 20px;
		max-width: 720px;
		margin-inline: auto;
		padding: 32px var(--bg-page-x) 128px;
	}
	h1 {
		margin: 0;
		font-size: clamp(32px, 6vw, 48px);
		font-weight: 600;
		line-height: 1.05;
		letter-spacing: -0.04em;
	}
	.step {
		max-width: 680px;
		margin-inline: auto;
		padding: 32px var(--bg-page-x) 128px;
	}
	.saved {
		display: flex;
		flex-direction: column;
		gap: 24px;
	}
	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--stay-column), 1fr));
		gap: 20px var(--stay-column-gap);
	}
	@media (max-width: 960px) {
		.trips {
			grid-template-columns: minmax(0, 1fr);
			padding-top: 16px;
		}
		.map {
			display: none;
		}
		.trip {
			max-width: none;
		}
	}
</style>
