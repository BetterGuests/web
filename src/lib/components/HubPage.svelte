<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		bare?: boolean;
		children: Snippet;
	}

	let { title, bare = false, children }: Props = $props();
</script>

<svelte:head>
	{#if !bare}<title>{title} · Hosting · Better Guests</title>{/if}
</svelte:head>

{#if !bare}<h1>{title}</h1>{/if}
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
