<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Segmented } from '#lib/brand/index.ts';
	import { activeTab, type DashboardTab } from '#lib/content/activeTab.ts';

	interface Props {
		tabs: readonly DashboardTab[];
		label: string;
		fallback?: string;
		variant?: 'pill' | 'underline';
	}

	let { tabs, label, fallback = '', variant = 'pill' }: Props = $props();

	const options = $derived(tabs.map((tab) => ({ value: tab.href, label: tab.label })));
	const current = $derived(activeTab(tabs, page.url.pathname)?.href ?? fallback);

	function open(href: string) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(href);
	}
</script>

<nav class="tabs" class:centered={variant === 'underline'} aria-label={label}>
	<Segmented
		{options}
		value={current}
		{label}
		mode="radio"
		{variant}
		fullWidth={variant === 'underline'}
		onchange={open}
	/>
</nav>

<style>
	.tabs {
		display: flex;
		flex-direction: column;
		max-width: 100%;
		overflow-x: auto;
		scrollbar-width: none;
	}
	@media (min-width: 720px) {
		.tabs.centered {
			align-self: center;
			width: 100%;
			max-width: 480px;
		}
	}
</style>
