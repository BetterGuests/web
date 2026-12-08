<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
</script>

<div class="reviews bg-state-fill" role="status" aria-busy="true" aria-label="Loading reviews">
	<Skeleton width="150px" height="23px" radius="6px" />
	<div class="row" aria-hidden="true">
		{#each [0, 1, 2] as card (card)}
			<Skeleton height="148px" radius="var(--bg-radius-card)" />
		{/each}
	</div>
</div>

<style>
	.reviews {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}
	.row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(300px, 82vw);
		justify-content: start;
		gap: 14px;
		padding-top: 4px;
		overflow: hidden;
	}
</style>
