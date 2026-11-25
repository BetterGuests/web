<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	let { rating, size = 14 }: { rating: number; size?: number } = $props();

	const filled = $derived(Math.round(rating));
</script>

<span class="stars" role="img" aria-label="{rating} out of 5 stars">
	{#each [1, 2, 3, 4, 5] as position (position)}
		<span class="star" class:off={position > filled}>
			<Icon name="star" {size} filled={position <= filled} />
		</span>
	{/each}
</span>

<style>
	.stars {
		display: inline-flex;
		gap: 2px;
		color: var(--bg-ink);
	}
	.star {
		display: inline-flex;
	}
	.off {
		color: var(--bg-ink-3);
	}
</style>
