<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
	import ReservationSkeleton from '#lib/components/ReservationSkeleton.svelte';

	let { view }: { view: 'overview' | 'listing' | 'payouts' | 'reservation' } = $props();

	const RAIL_TILES = [1, 2, 3, 4];
	const CHIPS = [1, 2, 3, 4, 5];
</script>

<div class="hub" class:railed={view !== 'payouts'} role="status" aria-label="Loading hosting">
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
			<Skeleton height="22px" width="180px" radius="11px" />
			<div class="cards">
				<Skeleton height="112px" width="min(300px, 100%)" radius="var(--bg-radius-chip)" />
				<Skeleton height="112px" width="min(300px, 100%)" radius="var(--bg-radius-chip)" />
			</div>
			<Skeleton height="260px" radius="var(--bg-radius-chip)" />
		{/if}
	</div>
</div>

<style>
	.hub {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
		gap: 28px;
		padding: 20px var(--bg-page-x) 64px;
	}
	.hub.railed {
		grid-template-columns: 184px minmax(0, 1fr);
	}
	.rail {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 4px;
	}
	.tile {
		display: block;
		aspect-ratio: 3 / 2;
	}
	.detail {
		display: flex;
		flex-direction: column;
		gap: 24px;
		min-width: 0;
	}
	.chips,
	.cards {
		display: flex;
		gap: 12px;
		overflow: hidden;
	}
	.chips > :global(*),
	.cards > :global(*) {
		flex: 0 0 auto;
	}
	.split {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(360px, 100%), 1fr));
		align-items: start;
		gap: 16px;
		max-width: 1120px;
	}
	@media (max-width: 900px) {
		.hub,
		.hub.railed {
			grid-template-columns: minmax(0, 1fr);
			gap: 20px;
			padding-top: 12px;
		}
		.rail {
			flex-direction: row;
			overflow: hidden;
		}
		.tile {
			flex: 0 0 80px;
			aspect-ratio: 1;
		}
	}
</style>
