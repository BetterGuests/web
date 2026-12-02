<script lang="ts">
	import { formatMoney } from '#lib/api/bookings.ts';
	import HostPlaceCard from '#lib/components/HostPlaceCard.svelte';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import type { ListingStats } from '#lib/stays/listingStats.ts';
	import type { ListingReviews } from '#lib/trips/types.ts';

	interface Props {
		listing: HostListing;
		stats: ListingStats;
		/** `null` while loading or if the reviews could not be loaded. */
		reviews: ListingReviews | null;
	}

	let { listing, stats, reviews }: Props = $props();

	const money = (cents: number) => formatMoney(cents, stats.currency);
	const latest = $derived(
		reviews?.reviews.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
	);
	const rows = $derived([
		{ label: 'Revenue', value: money(stats.revenueCents) },
		{ label: 'Pending payout', value: money(stats.pendingCents) },
		{ label: 'Nights booked ahead', value: String(stats.nightsAhead) },
		{ label: 'Upcoming stays', value: String(stats.upcoming) },
		{ label: 'Requests', value: String(stats.requests) },
		{
			label: 'Rating',
			value: reviews?.count ? `${reviews.average.toFixed(1)} (${reviews.count})` : '–'
		}
	]);
</script>

<HostPlaceCard {listing} framed>
	<dl class="rows">
		{#each rows as row (row.label)}
			<div class="row">
				<dt>{row.label}</dt>
				<dd>{row.value}</dd>
			</div>
		{/each}
	</dl>
	{#if latest}
		<figure class="review">
			<blockquote>{latest.comment}</blockquote>
			<figcaption>{latest.authorName}</figcaption>
		</figure>
	{/if}
</HostPlaceCard>

<style>
	.rows {
		display: grid;
		gap: 8px;
		margin: 0;
		padding-top: 12px;
		border-top: 1px solid var(--bg-hairline);
	}
	.row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		font-size: 14px;
	}
	dt {
		color: var(--bg-ink-2);
	}
	dd {
		margin: 0;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.review {
		margin: 0;
		padding: 10px 12px;
		border-radius: var(--bg-radius-chip);
		background: var(--bg-sunken);
		font-size: 13px;
		line-height: 1.4;
	}
	blockquote {
		display: -webkit-box;
		margin: 0;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}
	figcaption {
		margin-top: 4px;
		color: var(--bg-ink-2);
	}
</style>
