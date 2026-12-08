<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
</script>

<div class="list" role="status" aria-busy="true" aria-label="Loading messages">
	<Skeleton width="150px" height="32px" radius="10px" />
	{#each [0, 1, 2, 3, 4] as row (row)}
		<div class="row" aria-hidden="true">
			<Skeleton width="44px" height="44px" radius="999px" />
			<span class="text">
				<Skeleton width="55%" height="16px" radius="6px" />
				<Skeleton width="80%" height="14px" radius="6px" />
			</span>
		</div>
	{/each}
</div>

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: 16px;
		max-width: 420px;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 64px;
	}
	.text {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
</style>
