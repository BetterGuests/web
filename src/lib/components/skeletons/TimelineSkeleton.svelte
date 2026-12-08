<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';
</script>

<div class="timeline" aria-hidden="true">
	{#each [0, 1] as row (row)}
		<div class="row">
			<span class="when">
				<Skeleton width="28px" height="14px" radius="6px" />
				<Skeleton width="44px" height="44px" radius="999px" />
			</span>
			<Skeleton height="96px" radius="var(--bg-radius-card)" />
		</div>
	{/each}
</div>

<style>
	.timeline {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.row {
		display: grid;
		grid-template-columns: 52px minmax(0, 1fr);
		column-gap: 12px;
		align-items: start;
	}
	.when {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding-top: 16px;
	}
</style>
