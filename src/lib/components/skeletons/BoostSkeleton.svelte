<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
</script>

<div class="list" role="status" aria-busy="true" aria-label="Loading your boosts">
	{#each [0, 1] as card (card)}
		<div class="item" aria-hidden="true">
			<Skeleton width="55%" height="22px" radius="6px" />
			<Skeleton width="30%" height="18px" radius="6px" />
			<Skeleton height="44px" radius="999px" />
			<Skeleton width="40%" height="18px" radius="6px" />
			<Skeleton width="65%" height="40px" radius="6px" />
			<Skeleton height="48px" radius="999px" />
		</div>
	{/each}
</div>

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.item {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
	}
</style>
