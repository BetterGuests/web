<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import NotificationBadge from '#lib/components/NotificationBadge.svelte';
	import { sectionCounts } from '#lib/notifications/badges.ts';
	import { notificationState } from '#lib/notifications/notificationState.svelte.ts';
	import { tripsHref } from '#lib/stays/wishlistRoutes.ts';

	const LINE_HEIGHT = 20;
	const HIDDEN_PREFIXES = [
		'/stays/',
		'/book',
		'/sign-in',
		'/sign-up',
		'/verify',
		'/design',
		'/map',
		'/messages/',
		'/hosting/messages/',
		'/hosting/new',
		'/hosting/listings/',
		'/stay-preview'
	];
	const FULL_SCREEN_TRIP_STEP = /^\/trips\/[^/]+\/(?:checkout|tasks)(?:\/|$)/;

	const tabs = [
		{ key: 'explore', label: 'Explore', href: resolve('/'), icon: 'search' },
		{ key: 'trips', label: 'Trips', href: tripsHref(), icon: 'cal' },
		{ key: 'inbox', label: 'Inbox', href: resolve('/messages'), icon: 'chat' },
		{ key: 'profile', label: 'Profile', href: resolve('/account'), icon: 'profile' }
	];
	const alerts = $derived<Partial<Record<string, number>>>({
		trips: sectionCounts(notificationState.items).trips,
		inbox: notificationState.messages
	});
	const path = $derived(page.url.pathname);
	const activeIndex = $derived(tabs.findIndex((tab) => isActive(tab.href)));
	const hidden = $derived(
		HIDDEN_PREFIXES.some((prefix) => path.startsWith(prefix)) || FULL_SCREEN_TRIP_STEP.test(path)
	);

	function isActive(href: string) {
		if (href === resolve('/'))
			return path === '/' || path.startsWith('/stays') || path.startsWith('/search');
		return path.startsWith(href);
	}
</script>

{#if !hidden}
	<div class="dock">
		<nav class="bottom-bar" aria-label="Main" style:--index={Math.max(activeIndex, 0)}>
			<span class="pill" class:hidden={activeIndex < 0} aria-hidden="true"></span>
			{#each tabs as tab (tab.key)}
				{@const active = isActive(tab.href)}
				<a class="tab" class:active href={tab.href} aria-current={active ? 'page' : undefined}>
					<Icon name={tab.icon} size={LINE_HEIGHT} />
					<span class="label">{tab.label}</span>
					<span class="corner"><NotificationBadge count={alerts[tab.key] ?? 0} /></span>
				</a>
			{/each}
		</nav>
	</div>
{/if}

<style>
	.dock {
		display: none;
	}

	@media (max-width: 720px) {
		.dock {
			position: fixed;
			right: 0;
			bottom: 0;
			left: 0;
			z-index: 40;
			display: flex;
			justify-content: center;
			padding: 0 12px calc(12px + env(safe-area-inset-bottom));
			pointer-events: none;
		}
		:global(body:has(.dock)) {
			padding-bottom: calc(104px + env(safe-area-inset-bottom));
		}
	}

	.bottom-bar {
		--dock-pad: 2px;
		--dock-radius: 18px;
		position: relative;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		box-sizing: border-box;
		width: min(100%, 480px);
		padding: var(--dock-pad);
		border: 1px solid var(--bg-glass-edge);
		border-radius: var(--dock-radius);
		background: var(--bg-glass);
		backdrop-filter: blur(22px) saturate(1.5);
		-webkit-backdrop-filter: blur(22px) saturate(1.5);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.4),
			var(--shadow-4, var(--bg-shadow-floating));
		pointer-events: auto;
	}
	.pill {
		position: absolute;
		top: var(--dock-pad);
		bottom: var(--dock-pad);
		left: var(--dock-pad);
		width: calc((100% - 2 * var(--dock-pad)) / 4);
		border-radius: calc(var(--dock-radius) - var(--dock-pad));
		background: var(--bg-primary);
		transform: translateX(calc(var(--index) * 100%));
		transition:
			transform var(--motion-slow) var(--ease-out),
			opacity var(--motion-fast) var(--ease-out);
	}
	.pill.hidden {
		opacity: 0;
	}
	.tab {
		border: 0;
		background: transparent;
		font: inherit;
		cursor: pointer;
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		box-sizing: border-box;
		height: 64px;
		padding: 0 8px;
		border-radius: calc(var(--dock-radius) - var(--dock-pad));
		color: var(--bg-ink);
		text-decoration: none;
		user-select: none;
		white-space: nowrap;
		transition:
			color var(--motion-base) var(--ease-out),
			background-color var(--motion-fast) var(--ease-out);
	}
	.tab.active {
		color: var(--bg-on-primary);
	}
	@media (prefers-reduced-motion: reduce) {
		.pill {
			transition: opacity var(--motion-quick) linear;
		}
	}
	.corner {
		position: absolute;
		top: 4px;
		left: calc(50% + 6px);
	}
	.label {
		overflow: hidden;
		max-width: 100%;
		font-family: var(--bg-sans);
		font-size: 14px;
		font-weight: 500;
		line-height: 20px;
		text-align: center;
		text-overflow: ellipsis;
	}
	.tab:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.tab:not(.active):hover {
			background: var(--bg-hairline);
		}
	}
</style>
