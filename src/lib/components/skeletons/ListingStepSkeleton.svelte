<script lang="ts">
	import { Skeleton } from '#lib/brand/index.ts';

	let { step }: { step: 'photos' | 'price' | 'publish' } = $props();
</script>

<div class="stack" role="status" aria-busy="true" aria-label="Loading your listing">
	<Skeleton width="55%" height="35px" radius="10px" />
	{#if step === 'photos'}
		<div class="grid" aria-hidden="true">
			{#each [0, 1, 2, 3, 4, 5] as photo (photo)}
				<span class="photo"><Skeleton height="100%" radius="var(--bg-radius-chip)" /></span>
			{/each}
		</div>
	{:else if step === 'price'}
		<Skeleton height="96px" radius="var(--bg-radius-card)" />
		<Skeleton height="56px" radius="var(--bg-radius-chip)" />
	{:else}
		<div class="columns">
			<span class="preview"><Skeleton height="100%" radius="var(--bg-radius-card)" /></span>
			<Skeleton height="160px" radius="var(--bg-radius-card)" />
		</div>
	{/if}
</div>

<style>
	.stack {
		display: flex;
		flex-direction: column;
		gap: 20px;
		width: 100%;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
	}
	.photo {
		aspect-ratio: 1;
	}
	.preview {
		display: block;
		aspect-ratio: 3 / 2;
	}
	.columns {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	@media (min-width: 900px) {
		.columns {
			display: grid;
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
			align-items: start;
			gap: 24px;
		}
	}
	@media (min-width: 721px) {
		.grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
