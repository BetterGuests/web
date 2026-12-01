<script lang="ts">
	import type { Snippet } from 'svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import { toolSheet } from '#lib/ui/toolSheet.ts';

	interface Props {
		title: string;
		heading?: string;
		narrow?: boolean;
		column?: 'card' | 'split';
		actions?: Snippet;
		children: Snippet;
	}

	let { title, heading = title, narrow = false, column, actions, children }: Props = $props();

	const sheet = toolSheet();
</script>

<svelte:head>
	<title>{title} · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if sheet}
	<div class="in-sheet">
		{@render actions?.()}
		{@render children()}
	</div>
{:else}
	<div class="shell">
		<SiteBar back />
		<main class:narrow class={column}>
			<div class="heading-row">
				<h1>{heading}</h1>
				{@render actions?.()}
			</div>
			{@render children()}
		</main>
	</div>
{/if}

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.in-sheet {
		display: flex;
		flex-direction: column;
		gap: 20px;
		min-width: 0;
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
		--gutter: var(--bg-page-x);
	}
	main.narrow {
		max-width: 640px;
		margin: 0 auto;
		padding-inline: 20px;
		--gutter: 20px;
	}
	main.card {
		max-width: calc(var(--bg-trip-card-width) + 40px);
		margin: 0 auto;
		padding-inline: 20px;
		--gutter: 20px;
	}
	main.split {
		max-width: calc(var(--bg-detail-max) + 2 * var(--bg-page-x));
		margin: 0 auto;
	}
	@media (max-width: 900px) {
		main.split {
			max-width: calc(640px + 40px);
			padding-inline: 20px;
			--gutter: 20px;
		}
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
