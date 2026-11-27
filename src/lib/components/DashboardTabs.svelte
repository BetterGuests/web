<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Segmented } from '#lib/brand/index.ts';
	import { notificationState } from '#lib/notifications/notificationState.svelte.ts';
	import type { DashboardTab } from '#lib/content/dashboardTabs.ts';
	import { isHostingInbox } from '#lib/messages/inboxRoutes.ts';

	let { tabs, label }: { tabs: readonly DashboardTab[]; label: string } = $props();

	const options = $derived(
		tabs.map((tab) => ({
			value: tab.href,
			label: tab.label,
			count: tab.href === resolve('/hosting/messages') ? notificationState.hostMessages : 0
		}))
	);
	const current = $derived(
		tabs.find((tab) => tab.href === page.url.pathname)?.href ??
			(isHostingInbox(page.url.pathname) ? resolve('/hosting/messages') : '')
	);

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
	@media (max-width: 720px) {
		.tabs {
			margin-inline: calc(var(--bg-page-x, 16px) * -1);
			padding-inline: var(--bg-page-x, 16px);
			scroll-padding-inline: var(--bg-page-x, 16px);
		}
		.tabs :global(.bg-segmented) {
			gap: 6px;
			padding: 0;
			box-shadow: none;
		}
		.tabs :global(.bg-segmented .thumb) {
			top: 0;
			bottom: 0;
		}
		.tabs :global(.bg-segmented button) {
			height: 34px;
			padding: 0 12px;
			box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
			font-size: 14px;
		}
		.tabs :global(.bg-segmented button.selected) {
			box-shadow: none;
		}
	}
</style>
