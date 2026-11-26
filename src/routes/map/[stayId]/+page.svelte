<script lang="ts">
	import NearbyMap from '#lib/components/NearbyMap.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>{data.stay.title} · Map · Better Guests</title>
</svelte:head>

{#key data.stay.id}
	<NearbyMap stay={data.stay} />
{/key}

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
</style>
