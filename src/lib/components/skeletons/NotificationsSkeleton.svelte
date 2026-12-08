<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
</script>

<div class="list bg-state-fill" role="status" aria-busy="true" aria-label="Loading notifications">
	{#each [0, 1, 2, 3] as row (row)}
		<div class="card" aria-hidden="true">
			<Skeleton width="55%" height="17px" radius="6px" />
			<Skeleton width="85%" height="17px" radius="6px" />
			<Skeleton width="30%" height="13px" radius="6px" />
		</div>
	{/each}
</div>

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 16px 36px 16px 16px;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
</style>
