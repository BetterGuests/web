<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
	import TimelineSkeleton from '#lib/components/skeletons/TimelineSkeleton.svelte';
</script>

{#snippet person()}
	<div class="card bg-squircle">
		<Skeleton width="120px" height="22px" radius="6px" />
		<span class="person">
			<Skeleton width="44px" height="44px" radius="999px" />
			<Skeleton width="96px" height="16px" radius="6px" />
		</span>
	</div>
{/snippet}

<div class="stack" role="status" aria-busy="true" aria-label="Loading your reservation">
	<span class="photo"><Skeleton height="100%" radius="var(--bg-radius-card)" /></span>
	<div class="card bg-squircle">
		<Skeleton width="104px" height="22px" radius="6px" />
		<Skeleton width="60%" height="22px" radius="6px" />
		<Skeleton width="40%" height="22px" radius="6px" />
		<Skeleton width="88px" height="19px" radius="6px" />
	</div>
	<TimelineSkeleton />
	<Skeleton height="260px" radius="var(--bg-radius-card)" />
	{@render person()}
	{@render person()}
</div>

<style>
	.stack {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.photo {
		display: block;
		width: 88%;
		aspect-ratio: 3 / 2;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	.person {
		display: flex;
		align-items: center;
		gap: 12px;
	}
</style>
