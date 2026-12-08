<script lang="ts">
	import ClippedReview from '#lib/components/ClippedReview.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import ReviewCard from '#lib/components/ReviewCard.svelte';
	import type { Review } from '#lib/trips/types.ts';

	interface Props {
		reviews: readonly Review[];
		label?: string;
		showListing?: boolean;
	}

	let { reviews, label = 'Reviews', showListing = false }: Props = $props();

	let reading = $state<Review | null>(null);
	let open = $state(false);

	function read(review: Review) {
		reading = review;
		open = true;
	}
</script>

<ul class="row" aria-label={label}>
	{#each reviews as review (review.id)}
		<li>
			<ClippedReview
				{review}
				{showListing}
				onmore={() => {
					read(review);
				}}
			/>
		</li>
	{/each}
</ul>

<Modal bind:open title="Review" narrow>
	{#if reading}
		<ReviewCard review={reading} {showListing} />
	{/if}
</Modal>

<style>
	.row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(340px, 82vw);
		justify-content: start;
		gap: 14px;
		min-width: 0;
		margin: 0;
		padding: 4px 0 14px;
		margin-inline: calc(-1 * var(--gutter, var(--bg-page-x)));
		padding-inline: var(--gutter, var(--bg-page-x));
		scroll-padding-inline: var(--gutter, var(--bg-page-x));
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
		scroll-snap-type: x proximity;
	}
	.row > li {
		min-width: 0;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		scroll-snap-align: start;
	}
	.row :global(p) {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 6;
		line-clamp: 6;
	}
</style>
