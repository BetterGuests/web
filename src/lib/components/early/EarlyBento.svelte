<script lang="ts">
	import ListingGlobe from '#lib/components/early/ListingGlobe.svelte';
</script>

<section class="features" aria-labelledby="region-title">
	<h2 id="region-title">Starting in the United States</h2>
	<div class="sphere"><ListingGlobe /></div>
</section>

<style>
	.features {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 24px;
	}
	h2 {
		margin: 0;
		font-size: clamp(32px, 5vw, 56px);
		font-weight: 500;
		letter-spacing: -0.055em;
		line-height: 1.05;
		text-align: center;
		text-wrap: balance;
	}
	.sphere {
		width: 100%;
	}
</style>
