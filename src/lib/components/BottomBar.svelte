<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { useClerkContext } from 'svelte-clerk/client';
	import { untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import NotificationBadge from '#lib/components/NotificationBadge.svelte';
	import { navAlerts, tabBarNav } from '#lib/content/navigation.ts';
	import { notificationState } from '#lib/notifications/notificationState.svelte.ts';
	import { hostState, refreshHosting } from '#lib/stays/hostState.svelte.ts';

	const ICON_SIZE = 24;
	const PHOTO_SIZE = 26;
	const HIDDEN_PREFIXES = [
		'/stays/',
		'/book',
		'/sign-in',
		'/sign-up',
		'/verify',
		'/design',
		'/map',
		'/messages/',
		'/hosting/new',
		'/stay-preview'
	];
	const FULL_SCREEN_TRIP_STEP = /^\/trips\/[^/]+\/(?:checkout|tasks)(?:\/|$)/;
	const LISTING_EDIT_STEP = /^\/hosting\/listings\/[^/]+\/[^/]+/;

	const ctx = useClerkContext();

	$effect(() => {
		const userId = ctx.auth.userId;
		untrack(() => void refreshHosting(userId));
	});

	const tabs = $derived(tabBarNav(hostState.hosting));
	const photoSrc = $derived(ctx.user?.hasImage ? ctx.user.imageUrl : undefined);
	const alerts = $derived(
		navAlerts(notificationState.items, notificationState.messages, notificationState.unread)
	);
	const path = $derived(page.url.pathname);
	const activeIndex = $derived(tabs.findIndex((tab) => isActive(tab.href)));
	const hidden = $derived(
		HIDDEN_PREFIXES.some((prefix) => path.startsWith(prefix)) ||
			FULL_SCREEN_TRIP_STEP.test(path) ||
			LISTING_EDIT_STEP.test(path)
	);

	function isActive(href: string) {
		if (href === resolve('/'))
			return path === '/' || path.startsWith('/stays') || path.startsWith('/search');
		return path.startsWith(href);
	}
</script>

{#if !hidden}
	<div class="dock">
		<nav
			class="bottom-bar"
			aria-label="Main"
			style:--index={Math.max(activeIndex, 0)}
			style:--count={tabs.length}
		>
			<span class="pill" class:hidden={activeIndex < 0} aria-hidden="true"></span>
			{#each tabs as tab (tab.key)}
				{@const active = isActive(tab.href)}
				<a
					class="tab"
					class:active
					href={tab.href}
					aria-label={tab.label}
					aria-current={active ? 'page' : undefined}
				>
					{#if tab.key === 'profile' && photoSrc}
						<img class="photo" src={photoSrc} alt="" width={PHOTO_SIZE} height={PHOTO_SIZE} />
					{:else}
						<Icon name={tab.icon} size={ICON_SIZE} />
					{/if}
					<span class="corner"><NotificationBadge count={alerts[tab.key] ?? 0} /></span>
				</a>
			{/each}
		</nav>
	</div>
{/if}

<style>
	:global(:root[data-keyboard-open]) .dock {
		visibility: hidden;
	}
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
			padding-bottom: calc(92px + env(safe-area-inset-bottom));
		}
	}

	.bottom-bar {
		--dock-pad: 4px;
		--dock-radius: var(--bg-radius-pill);
		position: relative;
		display: grid;
		grid-template-columns: repeat(var(--count), minmax(0, 1fr));
		box-sizing: border-box;
		width: min(100%, 480px);
		padding: var(--dock-pad);
		border: 1px solid var(--bg-glass-edge);
		border-radius: var(--dock-radius);
		background: var(--bg-glass);
		backdrop-filter: blur(22px) saturate(1.5);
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
		width: calc((100% - 2 * var(--dock-pad)) / var(--count));
		border-radius: var(--dock-radius);
		background: color-mix(in srgb, var(--bg-ink) 12%, transparent);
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
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		height: 48px;
		padding: 0 2px;
		border-radius: var(--dock-radius);
		color: var(--bg-ink);
		text-decoration: none;
		user-select: none;
		white-space: nowrap;
		transition:
			color var(--motion-base) var(--ease-out),
			background-color var(--motion-fast) var(--ease-out);
	}
	@media (prefers-reduced-motion: reduce) {
		.pill {
			transition: opacity var(--motion-quick) linear;
		}
	}
	.photo {
		display: block;
		flex: 0 0 auto;
		border-radius: 50%;
		object-fit: cover;
		outline: 1.5px solid transparent;
		outline-offset: 2px;
		transition: outline-color var(--motion-base) var(--ease-out);
	}
	.active .photo {
		outline-color: var(--bg-ink);
	}
	.corner {
		position: absolute;
		top: 4px;
		left: calc(50% + 6px);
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
