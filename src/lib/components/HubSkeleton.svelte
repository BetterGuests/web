<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
	import HubDetailSkeleton from '#lib/components/HubDetailSkeleton.svelte';
	import { hubSkeletonIsWide, type HubSkeletonView } from '#lib/stays/hubSkeleton.ts';

	let { view }: { view: HubSkeletonView } = $props();

	const RAIL_TILES = [1, 2, 3, 4];
	const railed = $derived(!hubSkeletonIsWide(view));
</script>

<div class="hub" role="status" aria-label="Loading hosting">
	{#if view === 'overview'}
		<Skeleton height="clamp(180px, 30vw, 220px)" radius="var(--bg-radius-photo)" />
	{/if}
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
</style>
