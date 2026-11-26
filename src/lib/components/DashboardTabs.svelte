<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Segmented } from '#lib/brand/index.ts';
	import { notificationState } from '#lib/notifications/notificationState.svelte.ts';
	import type { DashboardTab } from '#lib/content/dashboardTabs.ts';

	let { tabs, label }: { tabs: readonly DashboardTab[]; label: string } = $props();

	const options = $derived(
		tabs.map((tab) => ({
			value: tab.href,
			label: tab.label,
			count: tab.href === resolve('/hosting/messages') ? notificationState.hostMessages : 0
		}))
	);
	const current = $derived(tabs.find((tab) => tab.href === page.url.pathname)?.href ?? '');

	function open(href: string) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(href);
	}
</script>

<nav class="tabs" aria-label={label}>
	<Segmented {options} value={current} {label} mode="radio" fullWidth={false} onchange={open} />
</nav>

<style>
	.tabs {
		display: flex;
		max-width: 100%;
		overflow-x: auto;
		scrollbar-width: none;
	}
</style>
