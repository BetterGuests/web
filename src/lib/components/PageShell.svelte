<script lang="ts">
	import type { Snippet } from 'svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';

	interface Props {
		title: string;
		heading?: string;
		narrow?: boolean;
		actions?: Snippet;
		children: Snippet;
	}

	let { title, heading = title, narrow = false, actions, children }: Props = $props();
</script>

<svelte:head>
	<title>{title} · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="shell">
	<SiteBar back />
	<main class:narrow>
		<div class="heading-row">
			<h1>{heading}</h1>
			{@render actions?.()}
		</div>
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
	.shell {
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 100dvh;
		overflow-x: clip;
	}
	main {
		display: flex;
		flex-direction: column;
		gap: 20px;
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		padding: 24px var(--bg-page-x) 96px;
	}
	main.narrow {
		max-width: 640px;
		margin: 0 auto;
		padding-inline: 20px;
	}
	.heading-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-height: 36px;
	}
	h1 {
		min-width: 0;
		margin: 0;
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
		overflow-wrap: anywhere;
	}
</style>
