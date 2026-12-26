<script lang="ts">
	import OtterMotion from '#lib/brand/components/OtterMotion.svelte';
	import ListingGlobe from '#lib/components/early/ListingGlobe.svelte';
</script>

<section class="features" aria-labelledby="region-title">
	<div class="region-head">
		<OtterMotion motion="uncleSam" label="Otter in an Uncle Sam hat" size="180px" />
		<h2 id="region-title">Join the Better-Guests club and get booking discounts today!</h2>
	</div>
	<div class="sphere"><ListingGlobe /></div>
</section>

<style>
	.features {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 24px;
	}
	.region-head {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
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
