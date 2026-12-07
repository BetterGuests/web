<script lang="ts">
	import { page } from '$app/state';
	import ArcadeGame from '#lib/components/ArcadeGame.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { problemFor } from '#lib/content/errorKinds.ts';

	const status = $derived(page.error?.offline === true ? 0 : page.status);
	const title = $derived(problemFor(status).title);
</script>

<svelte:head>
	<title>{title} · Better Guests</title>
</svelte:head>

<main>
	{#if status === 404}
		<ArcadeGame lost />
	{:else}
		<ProblemScreen error={{ status }} />
	{/if}
</main>

<style>
	main {
		display: flex;
		flex-direction: column;
		min-height: 100dvh;
		background: var(--bg-ground);
		color: var(--bg-ink);
	}
</style>
