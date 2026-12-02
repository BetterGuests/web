<script lang="ts">
	import { getReviewsForListings } from '#lib/api/reviews.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import GuestsToReview from '#lib/components/GuestsToReview.svelte';
	import HubPage from '#lib/components/HubPage.svelte';
	import PhotosWaitingCard from '#lib/components/PhotosWaitingCard.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import ReviewRow from '#lib/components/ReviewRow.svelte';
	import { getHostHub } from '#lib/stays/hostHub.ts';
	import type { Review } from '#lib/trips/types.ts';
	import { dependOn } from '#lib/ui/dependOn.ts';

	const MAX_REVIEWED_LISTINGS = 12;

	const hub = getHostHub();
	const listingIds = $derived(
		hub.listings
			.filter((listing) => listing.published)
			.slice(0, MAX_REVIEWED_LISTINGS)
			.map((listing) => listing.id)
	);

	let reviews = $state.raw<readonly Review[] | null>(null);
	let failed = $state(false);
	let attempt = $state(0);

	$effect(() => {
		const ids = listingIds;
		dependOn(attempt);
		let current = true;
		failed = false;
		getReviewsForListings(ids).then(
			(found) => {
				if (!current) return;
				reviews = found.toSorted((first, second) =>
					second.createdAt.localeCompare(first.createdAt)
				);
			},
			() => {
				if (current) failed = true;
			}
		);
		return () => {
			current = false;
		};
	});
</script>

<HubPage title="Reviews">
	<div class="todo">
		<PhotosWaitingCard />
		<GuestsToReview />
	</div>
	{#if failed}
		<RetryCard
			message="We could not load your reviews."
			busy={false}
			onretry={() => (attempt += 1)}
		/>
	{:else if reviews === null}
		<div role="status" aria-label="Loading reviews">
			<Skeleton height="220px" radius="var(--bg-radius-card)" />
		</div>
	{:else if reviews.length > 0}
		<section aria-labelledby="place-reviews">
			<h2 id="place-reviews">From your guests</h2>
			<ReviewRow {reviews} label="Reviews of your places" showListing />
		</section>
	{:else}
		<ProfileEmpty image="/icons/guests.png" title="No guest reviews yet" />
	{/if}
</HubPage>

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
	section {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-size: 19px;
		font-weight: 500;
	}
</style>
