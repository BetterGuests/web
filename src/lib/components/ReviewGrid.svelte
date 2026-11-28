<script lang="ts">
	import ClippedReview from '#lib/components/ClippedReview.svelte';
	import type { Review } from '#lib/trips/types.ts';

	let { reviews, onmore }: { reviews: readonly Review[]; onmore: () => void } = $props();
</script>

<ul class="grid" aria-label="Reviews">
	{#each reviews as review (review.id)}
		<li>
			<ClippedReview {review} {onmore} />
		</li>
	{/each}
</ul>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 32px 40px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		min-width: 0;
	}
	li :global(p) {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}

	@media (max-width: 720px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
