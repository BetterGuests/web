<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
	import HubDetailSkeleton from '#lib/components/HubDetailSkeleton.svelte';
	import { hubSkeletonIsWide, type HubSkeletonView } from '#lib/stays/hubSkeleton.ts';

	let { view }: { view: HubSkeletonView } = $props();

	const RAIL_TILES = [1, 2, 3, 4];
	const railed = $derived(!hubSkeletonIsWide(view));
</script>

<div class="hub" class:railed role="status" aria-label="Loading hosting">
	{#if railed}
		<div class="rail">
			{#each RAIL_TILES as tile (tile)}
				<span class="tile"><Skeleton height="100%" radius="var(--bg-radius-card)" /></span>
			{/each}
		</div>
	{/if}
	<HubDetailSkeleton {view} />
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
