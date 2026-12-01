<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
	import ReservationSkeleton from '#lib/components/ReservationSkeleton.svelte';

	let { view }: { view: 'overview' | 'listing' | 'payouts' | 'reservation' } = $props();

	const RAIL_TILES = [1, 2, 3, 4];
	const CHIPS = [1, 2, 3, 4, 5];
</script>

<div class="hub" role="status" aria-label="Loading hosting">
	{#if view === 'overview'}
		<Skeleton height="clamp(180px, 30vw, 220px)" radius="var(--bg-radius-photo)" />
	{/if}
	{#if view !== 'payouts'}
		<div class="rail">
			{#each RAIL_TILES as tile (tile)}
				<span class="tile"><Skeleton height="100%" radius="var(--bg-radius-card)" /></span>
			{/each}
		</div>
	{/if}
	<div class="detail">
		{#if view === 'payouts'}
			<Skeleton height="36px" width="180px" radius="12px" />
			<div class="split">
				<Skeleton height="332px" radius="var(--bg-radius-chip)" />
				<Skeleton height="220px" radius="var(--bg-radius-chip)" />
			</div>
		{:else if view === 'reservation'}
			<Skeleton height="36px" width="220px" radius="var(--bg-radius-chip)" />
			<ReservationSkeleton />
		{:else if view === 'listing'}
			<Skeleton height="clamp(160px, 18vw, 220px)" radius="var(--bg-radius-chip)" />
			<div class="chips">
				{#each CHIPS as chip (chip)}
					<Skeleton width="84px" height="38px" radius="999px" />
				{/each}
			</div>
			<div class="split even">
				<Skeleton height="420px" radius="var(--bg-radius-chip)" />
				<Skeleton height="260px" radius="var(--bg-radius-chip)" />
			</div>
		{:else}
			<Skeleton height="44px" radius="0" />
			<Skeleton height="260px" radius="var(--bg-radius-chip)" />
		{/if}
	</div>
</div>

<style>
	.hub {
		display: flex;
		flex-direction: column;
		gap: 20px;
		box-sizing: border-box;
		width: 100%;
		max-width: 1104px;
		margin-inline: auto;
		padding: 12px var(--bg-page-x) 64px;
	}
	.rail {
		display: flex;
		gap: 12px;
		padding: 4px;
		overflow: hidden;
	}
	.tile {
		display: block;
		flex: 0 0 80px;
		aspect-ratio: 1;
	}
	.detail {
		display: flex;
		flex-direction: column;
		gap: 24px;
		min-width: 0;
	}
	.chips {
		display: flex;
		gap: 12px;
		overflow: hidden;
	}
	.chips > :global(*) {
		flex: 0 0 auto;
	}
	.split {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(360px, 100%), 1fr));
		align-items: start;
		gap: 16px;
	}
</style>
