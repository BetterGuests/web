<script lang="ts">
	import { Avatar } from '#lib/brand/index.ts';
	import Stars from '#lib/components/Stars.svelte';
	import { reviewMonth } from '#lib/trips/trips.ts';
	import type { Review } from '#lib/trips/types.ts';

	let { review, showListing = false }: { review: Review; showListing?: boolean } = $props();
</script>

<article class="review">
	<header>
		<Avatar name={review.authorName} size="sm" />
		<span class="who">
			<strong>{review.authorName}</strong>
			<span class="meta">
				{reviewMonth(review.createdAt)}{showListing && review.listingTitle
					? ` · ${review.listingTitle}`
					: ''}
			</span>
		</span>
	</header>
	<Stars rating={review.rating} />
	<p>{review.comment}</p>
</article>

<style>
	.review {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}
	header {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.who {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.meta {
		color: var(--bg-ink-3);
		font-size: 13px;
	}
	p {
		margin: 0;
		font-size: 16px;
		line-height: 1.5;
		overflow-wrap: anywhere;
		white-space: pre-line;
	}
</style>
