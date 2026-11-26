<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import ReviewCard from '#lib/components/ReviewCard.svelte';
	import type { Review } from '#lib/trips/types.ts';

	let { reviews, onmore }: { reviews: readonly Review[]; onmore: () => void } = $props();

	const clipped = new SvelteSet<string>();

	function watchClipping(id: string) {
		return (item: HTMLElement) => {
			const text = item.querySelector('p');
			if (!text) return;
			const observer = new ResizeObserver(() => {
				if (text.scrollHeight > text.clientHeight) clipped.add(id);
				else clipped.delete(id);
			});
			observer.observe(text);
			return () => {
				observer.disconnect();
			};
		};
	}
</script>

<ul class="grid" aria-label="Reviews">
	{#each reviews as review (review.id)}
		<li {@attach watchClipping(review.id)}>
			<ReviewCard {review} />
			{#if clipped.has(review.id)}
				<button class="more" type="button" onclick={onmore}>Show more</button>
			{/if}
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
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		min-width: 0;
	}
	li :global(p) {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}
	.more {
		min-height: 32px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	.more:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}

	@media (max-width: 720px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
