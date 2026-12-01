<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
	import ReservationSkeleton from '#lib/components/ReservationSkeleton.svelte';
	import type { HubSkeletonView } from '#lib/stays/hubSkeleton.ts';

	interface Props {
		view: HubSkeletonView;
		/** Draw a title placeholder. Pages that already render their own title pass false. */
		heading?: boolean;
	}

	let { view, heading = true }: Props = $props();

	const CHIPS = [1, 2, 3, 4, 5];
</script>

<div class="detail">
	{#if view === 'payouts'}
		{#if heading}<Skeleton height="36px" width="180px" radius="12px" />{/if}
		<div class="split">
			<Skeleton height="332px" radius="var(--bg-radius-chip)" />
			<Skeleton height="220px" radius="var(--bg-radius-chip)" />
		</div>
	{:else if view === 'reviews'}
		{#if heading}<Skeleton height="36px" width="150px" radius="12px" />{/if}
		<div class="split even">
			<Skeleton height="120px" radius="var(--bg-radius-card)" />
			<Skeleton height="120px" radius="var(--bg-radius-card)" />
		</div>
		<Skeleton height="220px" radius="var(--bg-radius-card)" />
	{:else if view === 'requests'}
		{#if heading}<Skeleton height="36px" width="220px" radius="12px" />{/if}
		<Skeleton height="330px" radius="var(--bg-radius-card)" />
	{:else if view === 'reservation'}
		{#if heading}<Skeleton height="36px" width="220px" radius="var(--bg-radius-chip)" />{/if}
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

<style>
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
</style>
