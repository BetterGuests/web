<script lang="ts">
	import type { Snippet } from 'svelte';
	import { TopBar } from '#lib/brand/index.ts';

	interface Props {
		title: string;
		backHref: string;
		children: Snippet;
	}

	let { title, backHref, children }: Props = $props();
</script>

<svelte:head>
	<title>{title} · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="screen">
	<main class="content">
		<TopBar {backHref} {title} heading />
		{@render children()}
	</main>
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.screen {
		box-sizing: border-box;
		width: 100%;
		min-height: 100dvh;
		padding: 8px 0 max(48px, env(safe-area-inset-bottom));
		overflow-x: clip;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 14px;
		box-sizing: border-box;
		width: 100%;
		max-width: calc(var(--bg-detail-max) + 2 * var(--bg-page-x));
		min-width: 0;
		margin: 0 auto;
		padding: 0 var(--bg-page-x);
	}
</style>
