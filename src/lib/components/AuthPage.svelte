<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { Button, TopBar } from '#lib/brand/index.ts';
	import { resolveDestination } from '#lib/auth/paths.ts';
	import { authOverlay, openAuth } from '#lib/auth/authOverlay.svelte.ts';

	const destination = $derived(resolveDestination(page.url));

	function reopen() {
		openAuth({ next: destination });
	}

	onMount(reopen);
</script>

<div class="screen">
	<TopBar backHref="/" />
	<main class="content">
		<h1 class="serif">Log in or <em>sign up.</em></h1>
		<p class="lead">Use your phone, your email, Google or Facebook. The steps are the same.</p>
		{#if !authOverlay.isOpen}
			<Button fullWidth onclick={reopen}>Continue</Button>
		{/if}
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
		padding: 8px 20px 24px;
		box-sizing: border-box;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.serif {
		margin: 4px 0 0;
		font-family: var(--bg-sans);
		font-size: 36px;
		font-weight: 500;
		line-height: 1;
		letter-spacing: -0.06em;
	}
	em {
		color: var(--bg-accent);
		font-style: italic;
	}
	.lead {
		margin: 0 0 8px;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
</style>
