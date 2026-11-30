<script lang="ts">
	import { page } from '$app/state';
	import { listingShareCard } from '#lib/stays/shareCard.ts';
	import type { ShareableStay } from '#lib/stays/types.ts';

	let { stay, apiBaseUrl }: { stay: ShareableStay; apiBaseUrl: string } = $props();

	const card = $derived(listingShareCard(stay, { site: page.url.origin, api: apiBaseUrl }));
</script>

<svelte:head>
	<meta property="og:site_name" content="Better Guests" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={card.title} />
	<meta property="og:description" content={card.description} />
	<meta property="og:url" content={card.url} />
	<meta property="og:image" content={card.image} />
	<meta property="og:image:alt" content={card.imageAlt} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>
