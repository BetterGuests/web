<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<svelte:head>
	<title>{title} · Hosting · Better Guests</title>
</svelte:head>

<h1>{title}</h1>
{@render children()}

<style>
	h1 {
		margin: 0;
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
</style>
