<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
	import TimelineSkeleton from '#lib/components/skeletons/TimelineSkeleton.svelte';
</script>

<div class="stack" role="status" aria-busy="true" aria-label="Loading your trip">
	<div class="card bg-squircle" aria-hidden="true">
		<Skeleton width="96px" height="22px" radius="6px" />
		<div class="listing">
			<Skeleton width="80px" height="80px" radius="var(--bg-radius-chip)" />
			<span class="text">
				<Skeleton width="75%" height="16px" radius="6px" />
				<Skeleton width="45%" height="14px" radius="6px" />
				<Skeleton width="65%" height="14px" radius="6px" />
			</span>
		</div>
		<Skeleton height="44px" radius="999px" />
	</div>
	<TimelineSkeleton />
	<Skeleton height="86px" radius="var(--bg-radius-card)" />
	<Skeleton height="56px" radius="var(--bg-radius-card)" />
</div>

<style>
	.stack {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	.listing {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.text {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
</style>
