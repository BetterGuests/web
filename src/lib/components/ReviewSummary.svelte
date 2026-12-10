<script lang="ts">
	import { getGuestReviewSummary, getListingReviewSummary } from '#lib/api/reviews.ts';
	import { summaryLabel, summaryUpdated, type SummarySource } from '#lib/api/reviewSummary.ts';
	import type { ReviewSummary } from '#lib/trips/types.ts';

	let {
		source,
		id,
		settled = $bindable(false)
	}: { source: SummarySource; id: string; settled?: boolean } = $props();

	let found = $state<ReviewSummary | null>(null);
	const updated = $derived(summaryUpdated(found?.updatedAt));

	function fetchSummary(wantedSource: SummarySource, wantedId: string): Promise<ReviewSummary> {
		return wantedSource === 'listing'
			? getListingReviewSummary(wantedId)
			: getGuestReviewSummary(wantedId);
	}

	$effect(() => {
		const wantedSource = source;
		const wantedId = id;
		found = null;
		settled = false;
		fetchSummary(wantedSource, wantedId)
			.then((summary) => {
				if (wantedSource === source && wantedId === id) found = summary;
			})
			.catch(() => {
				found = null;
			})
			.finally(() => {
				if (wantedSource === source && wantedId === id) settled = true;
			});
	});
</script>

{#if found?.summary}
	<figure class="summary">
		<figcaption>
			<span class="label">{summaryLabel(source, found.reviewCount)}</span>
			{#if updated}<span class="updated">{updated}</span>{/if}
		</figcaption>
		<p>{found.summary}</p>
	</figure>
{/if}

<style>
	.summary {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 0;
		padding: 12px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-nested);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
	}
	figcaption {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 2px 12px;
		font-size: 12px;
	}
	.label {
		color: var(--bg-ink-2);
		font-weight: 600;
		letter-spacing: 0.02em;
	}
	.updated {
		color: var(--bg-ink-3);
		font-variant-numeric: tabular-nums;
	}
	p {
		margin: 0;
		color: var(--bg-ink);
		font-size: 14px;
		line-height: 1.5;
		text-wrap: pretty;
	}
</style>
