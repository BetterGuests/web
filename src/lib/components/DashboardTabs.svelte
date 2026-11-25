<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import NotificationBadge from '#lib/components/NotificationBadge.svelte';
	import { notificationState } from '#lib/notifications/notificationState.svelte.ts';
	import type { DashboardTab } from '#lib/content/dashboardTabs.ts';

	let { tabs, label }: { tabs: readonly DashboardTab[]; label: string } = $props();
</script>

<nav class="tabs" aria-label={label}>
	{#each tabs as tab (tab.href)}
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<a
			class="tab"
			href={tab.href}
			aria-current={page.url.pathname === tab.href ? 'page' : undefined}
		>
			{tab.label}
			{#if tab.href === resolve('/hosting/messages')}
				<NotificationBadge count={notificationState.hostMessages} />
			{/if}
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	{/each}
</nav>

<style>
	.tabs {
		display: flex;
		gap: 4px;
		max-width: 100%;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.tab {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		gap: 6px;
		padding: 10px 14px;
		border-radius: var(--bg-radius-pill);
		color: var(--bg-ink-2);
		font-size: 15px;
		font-weight: 500;
		text-decoration: none;
	}
	.tab:hover {
		background: var(--bg-sunken);
	}
	.tab[aria-current='page'] {
		background: var(--bg-ink);
		color: var(--bg-ground);
	}
	.tab:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
</style>
