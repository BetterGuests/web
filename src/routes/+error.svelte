<script lang="ts">
	import { page } from '$app/state';
	import LostPage from '#lib/components/LostPage.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { problemFor } from '#lib/content/errorKinds.ts';

	const status = $derived(page.error?.offline === true ? 0 : page.status);
	const title = $derived(problemFor(status).title);
</script>

<svelte:head>
	<title>{title} · Better Guests</title>
</svelte:head>

{#if status === 404}
	<LostPage />
{:else}
	<main>
		<ProblemScreen error={{ status }} />
	</main>
{/if}

<style>
	main {
		display: flex;
		flex-direction: column;
		min-height: 100dvh;
		background: var(--bg-ground);
		color: var(--bg-ink);
	}
</style>
