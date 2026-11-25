<script lang="ts">
	import ReviewCard from '#lib/components/ReviewCard.svelte';
	import type { Review } from '#lib/trips/types.ts';

	interface Props {
		reviews: readonly Review[];
		label?: string;
		showListing?: boolean;
	}

	let { reviews, label = 'Reviews', showListing = false }: Props = $props();
</script>

<ul class="row" aria-label={label}>
	{#each reviews as review (review.id)}
		<li>
			<ReviewCard {review} {showListing} />
		</li>
	{/each}
</ul>

<style>
	.row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(340px, 82vw);
		justify-content: start;
		gap: 14px;
		min-width: 0;
		margin: 0;
		padding: 4px 2px 14px;
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
		scroll-snap-type: x proximity;
	}
	li {
		padding: 20px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		scroll-snap-align: start;
	}
	li :global(p) {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 6;
		line-clamp: 6;
	}
</style>
