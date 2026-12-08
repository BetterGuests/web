<script lang="ts">
	import '#lib/brand/components/stay-row.css';
	import { ListingCardSkeleton } from '#lib/brand/index.ts';
</script>

<div role="status" aria-busy="true" aria-label="Loading your listings">
	<ul class="bg-stay-list places" aria-hidden="true">
		{#each [0, 1, 2, 3] as card (card)}
			<li class="bg-stay-item"><ListingCardSkeleton /></li>
		{/each}
	</ul>
</div>

<style>
	.places {
		--stay-column: clamp(180px, 44vw, 220px);
	}
</style>
