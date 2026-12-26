<script lang="ts">
	import { Button } from '#lib/brand/index.ts';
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
		<Button variant="ghost" size="sm" class="more" onclick={onmore}>Show more</Button>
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
	:global(.bg-button.more) {
		align-self: flex-start;
		margin-left: -14px;
	}
</style>
