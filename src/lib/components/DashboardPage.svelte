<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import DashboardTabs from '#lib/components/DashboardTabs.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import { activeTab } from '#lib/content/activeTab.ts';
	import type { DashboardTab } from '#lib/content/dashboardTabs.ts';

	interface Props {
		title: string;
		area?: string;
		tabs?: readonly DashboardTab[];
		fullBleed?: boolean;
		children: Snippet;
	}

	let { title, area = 'Hosting', tabs = [], fullBleed = false, children }: Props = $props();

	const sections = $derived(activeTab(tabs, page.url.pathname)?.sections);
</script>

<svelte:head>
	<title>{title} · {area} · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="shell" class:full-bleed={fullBleed}>
	{#snippet areaTabs()}
		<DashboardTabs {tabs} label={area} />
	{/snippet}
	<SiteBarSlot center={tabs.length > 0 ? areaTabs : undefined} />
	<main class="body">
		<h1 class="heading">{title}</h1>
		{#if sections}
			<DashboardTabs tabs={sections} label="{area} sections" />
		{/if}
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
	.body {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 20px;
		min-width: 0;
		padding: 24px var(--bg-page-x) 64px;
	}
	.body > :global(.empty),
	.body > :global(:has(> .empty)),
	.body > :global(:has(> .empty)) > :global(.empty) {
		flex: 1 1 auto;
	}
	.body > :global(:has(> .empty)) {
		display: flex;
		flex-direction: column;
	}
	.full-bleed {
		--bg-page-x: 16px;
		min-height: 100dvh;
	}
	@media (min-width: 1100px) {
		.full-bleed {
			height: 100dvh;
			overflow: hidden;
		}
		.full-bleed .body {
			min-height: 0;
		}
		.full-bleed :global(.site-bar) {
			background: transparent;
			box-shadow: none;
		}
		.full-bleed :global(.site-bar .bg-segmented) {
			background: color-mix(in srgb, var(--bg-card) 58%, transparent);
			backdrop-filter: blur(20px) saturate(1.4);
		}
	}
	.full-bleed .body {
		position: relative;
		flex: 1 1 auto;
		gap: 16px;
		padding: 16px;
		isolation: isolate;
	}
	.full-bleed .heading {
		position: relative;
		z-index: 1;
		pointer-events: none;
	}
	.heading {
		margin: 0;
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
</style>
