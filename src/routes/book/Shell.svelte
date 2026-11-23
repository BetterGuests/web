<script lang="ts">
	import { TopBar } from '#lib/brand/index.ts';

	import type { Snippet } from 'svelte';

	interface Props {
		backHref?: string;
		children: Snippet;
	}

	let { backHref = '/', children }: Props = $props();
</script>

<div class="screen">
	<TopBar {backHref} />
	<main class="content">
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
		display: flex;
		flex-direction: column;
		max-width: 480px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 8px 20px 0;
		box-sizing: border-box;
	}
	.content {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		gap: 12px;
		padding-bottom: 12px;
	}
</style>
