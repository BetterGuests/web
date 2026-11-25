<script lang="ts">
	import type { Snippet } from 'svelte';
	import DashboardTabs from '#lib/components/DashboardTabs.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import { HOST_TABS, type DashboardTab } from '#lib/content/dashboardTabs.ts';

	interface Props {
		title: string;
		area?: string;
		tabs?: readonly DashboardTab[];
		children: Snippet;
	}

	let { title, area = 'Dashboard', tabs = HOST_TABS, children }: Props = $props();
</script>

<svelte:head>
	<title>{title} · {area} · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="shell">
	<SiteBar back>
		{#snippet center()}
			<DashboardTabs {tabs} label={area} />
		{/snippet}
	</SiteBar>
	<main class="body">
		<h1 class="heading">{title}</h1>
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
		overflow-x: clip;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 20px;
		min-width: 0;
		padding: 24px var(--bg-page-x) 64px;
	}
	.heading {
		margin: 0;
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
</style>
