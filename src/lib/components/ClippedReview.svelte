<script lang="ts">
	import ReviewCard from '#lib/components/ReviewCard.svelte';
	import type { Review } from '#lib/trips/types.ts';

	interface Props {
		review: Review;
		showListing?: boolean;
		onmore: () => void;
	}

	let { review, showListing = false, onmore }: Props = $props();

	let clipped = $state(false);

	function watchClipping(box: HTMLElement) {
		const text = box.querySelector('p');
		if (!text) return;
		const observer = new ResizeObserver(() => {
			clipped = text.scrollHeight > text.clientHeight;
		});
		observer.observe(text);
		return () => {
			observer.disconnect();
		};
	}
</script>

<div class="clipped" {@attach watchClipping}>
	<ReviewCard {review} {showListing} />
	{#if clipped}
		<button class="more" type="button" onclick={onmore}>Show more</button>
	{/if}
</div>

<style>
	.clipped {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		min-width: 0;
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
</style>
