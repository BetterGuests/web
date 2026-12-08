<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
</script>

<div class="rows" role="status" aria-busy="true" aria-label="Loading trips">
	{#each [0, 1, 2] as row (row)}
		<div class="card bg-squircle" aria-hidden="true">
			<span class="thumb">
				<Skeleton height="100%" radius="var(--bg-radius-nested)" />
			</span>
			<span class="text">
				<Skeleton width="70%" height="18px" radius="6px" />
				<Skeleton width="55%" height="13px" radius="6px" />
				<Skeleton width="45%" height="13px" radius="6px" />
				<span class="status"><Skeleton width="88px" height="22px" radius="999px" /></span>
			</span>
		</div>
	{/each}
</div>

<style>
	.rows {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	.card {
		display: flex;
		align-items: center;
		gap: 18px;
		padding: var(--bg-card-pad);
		background: var(--bg-card);
	}
	.thumb {
		flex: none;
		width: 112px;
		aspect-ratio: 1;
	}
	.text {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 7px;
		min-width: 0;
	}
	.status {
		margin-top: 8px;
	}
	@media (max-width: 480px) {
		.thumb {
			width: 88px;
		}
	}
</style>
