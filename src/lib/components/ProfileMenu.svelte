<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk/client';
	import { Avatar } from '#lib/brand/index.ts';
	import { adminState, refreshAdmin } from '#lib/auth/adminState.svelte.ts';
	import { hostState, refreshHosting } from '#lib/stays/hostState.svelte.ts';
	import { sectionCounts } from '#lib/notifications/badges.ts';
	import { notificationState } from '#lib/notifications/notificationState.svelte.ts';
	import NotificationBadge from '#lib/components/NotificationBadge.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { openFeedback } from '#lib/feedback/feedbackOverlay.svelte.ts';
	import { popIn, popOut } from '#lib/ui/motion.ts';
	import {
		isInsideNotifications,
		openNotificationsInstead
	} from '#lib/ui/notificationsOverlay.svelte.ts';
	import { openSettings } from '#lib/ui/settingsOverlay.svelte.ts';
	import { initTheme, setTheme, theme, type ThemePreference } from '#lib/ui/theme.svelte.ts';
	import { loadViewedStays, viewedStays } from '#lib/stays/viewedStays.svelte.ts';
	import { loadWishlists, wishlists } from '#lib/stays/wishlists.svelte.ts';

	interface Entry {
		label: string;
		path: '/account' | '/trips';
		hash: string;
		icon: string;
		count?: number;
		alerts?: number;
	}

	const ctx = useClerkContext();
	const fullName = $derived(ctx.user?.fullName?.trim() ?? '');
	const photoSrc = $derived(ctx.user?.hasImage ? ctx.user.imageUrl : undefined);

	$effect(() => {
		void refreshAdmin(ctx.auth.userId);
	});

	$effect(() => {
		const userId = ctx.auth.userId;
		untrack(() => void refreshHosting(userId));
	});

	const wishlistCount = $derived(wishlists.items.length);
	const viewedCount = $derived(viewedStays.ids.length);
	const sections = $derived(sectionCounts(notificationState.items));
	const waiting = $derived(notificationState.unread + notificationState.messages);

	const travel = $derived<Entry[]>([
		{ label: 'Trips', path: '/trips', hash: '', icon: 'cal', alerts: sections.trips },
		{
			label: 'Wishlists',
			path: '/account',
			hash: '#wishlists',
			icon: 'bookmark',
			count: wishlistCount
		},
		{
			label: 'Recently viewed',
			path: '/account',
			hash: '#viewed',
			icon: 'pin',
			count: viewedCount
		},
		{
			label: 'Reviews',
			path: '/account',
			hash: '#reviews',
			icon: 'star',
			alerts: sections.reviews
		}
	]);

	const THEMES: { value: ThemePreference; label: string; icon: string }[] = [
		{ value: 'light', label: 'Light theme', icon: 'sun' },
		{ value: 'dark', label: 'Dark theme', icon: 'moon' },
		{ value: 'system', label: 'System theme', icon: 'system' }
	];

	let open = $state(false);
	let root = $state<HTMLElement>();
	let trigger = $state<HTMLButtonElement>();
	let menu = $state<HTMLElement>();

	$effect(() => {
		initTheme();
		loadWishlists();
		loadViewedStays();
	});

	function items(): HTMLElement[] {
		return menu ? [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')] : [];
	}

	function focusItem(index: number) {
		const all = items();
		if (all.length === 0) return;
		all[(index + all.length) % all.length]?.focus();
	}

	async function openMenu(fromKeyboard: boolean) {
		open = true;
		void refreshHosting(ctx.auth.userId);
		await tick();
		if (fromKeyboard) focusItem(0);
		else menu?.focus();
	}

	function closeMenu() {
		open = false;
	}

	afterNavigate(closeMenu);

	function handleTriggerClick(event: MouseEvent) {
		if (open) closeMenu();
		else void openMenu(event.detail === 0);
	}

	function handleTriggerKey(event: KeyboardEvent) {
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			void openMenu(true);
		}
	}

	function handleMenuKey(event: KeyboardEvent) {
		const all = items();
		const focused = document.activeElement;
		const current = focused instanceof HTMLElement ? all.indexOf(focused) : -1;
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			focusItem(current + 1);
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			focusItem(current < 0 ? -1 : current - 1);
		} else if (event.key === 'Home') {
			event.preventDefault();
			focusItem(0);
		} else if (event.key === 'End') {
			event.preventDefault();
			focusItem(-1);
		} else if (event.key === 'Escape') {
			event.preventDefault();
			closeMenu();
			trigger?.focus();
		} else if (event.key === 'Tab') {
			closeMenu();
		}
	}

	function handleWindowPointer(event: PointerEvent) {
		if (!open || isInsideNotifications(event.target)) return;
		const target = event.target;
		if (root && target instanceof Node && !root.contains(target)) closeMenu();
	}

	async function logOut() {
		closeMenu();
		await ctx.clerk?.signOut({ redirectUrl: '/' });
	}
</script>

<svelte:window onpointerdown={handleWindowPointer} />

<div class="anchor" bind:this={root}>
	<button
		class="trigger"
		type="button"
		aria-label={waiting ? `Your profile menu, ${waiting} new` : 'Your profile menu'}
		aria-haspopup="menu"
		aria-expanded={open}
		bind:this={trigger}
		onclick={handleTriggerClick}
		onkeydown={handleTriggerKey}
	>
		<Avatar name={fullName} src={photoSrc} size="sm" />
		<span class="corner" aria-hidden="true"><NotificationBadge count={waiting} /></span>
	</button>
	<button
		class="menu-toggle"
		type="button"
		tabindex="-1"
		aria-hidden="true"
		onclick={handleTriggerClick}
	>
		<Icon name="menu" size={20} />
	</button>
	{#if open}
		<div class="popover" data-notifications-anchor in:popIn out:popOut>
			<div
				class="menu"
				role="menu"
				aria-label="Your profile"
				tabindex="-1"
				bind:this={menu}
				onkeydown={handleMenuKey}
			>
				<a
					class="item"
					role="menuitem"
					tabindex="-1"
					href={resolve('/account')}
					onclick={closeMenu}
				>
					<span class="label">View profile</span>
					<Avatar name={fullName} src={photoSrc} size="sm" />
				</a>
				<button
					class="item"
					type="button"
					role="menuitem"
					tabindex="-1"
					onclick={() => {
						closeMenu();
						openFeedback(page.url.pathname);
					}}
				>
					<span class="label">Send feedback</span>
					<Icon name="chat" size={18} />
				</button>
				<div class="section" role="group" aria-label="Inbox">
					<a
						class="item"
						role="menuitem"
						tabindex="-1"
						href={resolve('/messages')}
						onclick={closeMenu}
					>
						<span class="label">Messages</span>
						<NotificationBadge count={notificationState.messages} />
						<Icon name="chat" size={18} />
					</a>
					<a
						class="item"
						role="menuitem"
						tabindex="-1"
						href={resolve('/notifications')}
						onclick={(event) => {
							openNotificationsInstead(event);
							if (!event.defaultPrevented) closeMenu();
						}}
					>
						<span class="label">Notifications</span>
						<NotificationBadge count={notificationState.unread} />
						<Icon name="bell" size={18} />
					</a>
				</div>
				<div class="section" role="group" aria-label="Travel">
					<!-- eslint-disable svelte/no-navigation-without-resolve -->
					{#each travel as entry (entry.label)}
						<a
							class="item"
							role="menuitem"
							tabindex="-1"
							href={`${resolve(entry.path)}${entry.hash}`}
							onclick={closeMenu}
						>
							<span class="label">{entry.label}</span>
							{#if entry.count}<span class="count">{entry.count}</span>{/if}
							<NotificationBadge count={entry.alerts ?? 0} />
							<Icon name={entry.icon} size={18} />
						</a>
					{/each}
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				</div>
				{#if hostState.hosting}
					<div class="section" role="group" aria-label="Hosting">
						<a
							class="item"
							role="menuitem"
							tabindex="-1"
							href={resolve('/hosting')}
							onclick={closeMenu}
						>
							<span class="label">Dashboard</span>
							<NotificationBadge count={sections.dashboard} />
							<Icon name="cal" size={18} />
						</a>
					</div>
				{/if}
				<div class="section" role="group" aria-label="Account">
					<button
						class="item"
						type="button"
						role="menuitem"
						tabindex="-1"
						onclick={() => {
							closeMenu();
							openSettings('profile');
						}}
					>
						<span class="label">Settings</span>
						<Icon name="gear" size={18} />
					</button>
					<a class="item" role="menuitem" tabindex="-1" href={resolve('/help')} onclick={closeMenu}>
						<span class="label">Help center</span>
						<Icon name="help" size={18} />
					</a>
					<button
						class="item"
						type="button"
						role="menuitem"
						tabindex="-1"
						onclick={() => {
							void logOut();
						}}
					>
						<span class="label">Log out</span>
						<Icon name="logout" size={18} />
					</button>
				</div>
				<div class="rule" role="separator"></div>
				<div class="theme-row">
					<span class="label">Theme</span>
					<div class="theme" role="radiogroup" aria-label="Theme">
						{#each THEMES as option (option.value)}
							<button
								type="button"
								role="radio"
								class="theme-btn"
								class:on={theme.preference === option.value}
								aria-checked={theme.preference === option.value}
								aria-label={option.label}
								onclick={() => {
									setTheme(option.value);
								}}
							>
								<Icon name={option.icon} size={16} />
							</button>
						{/each}
					</div>
				</div>
				{#if adminState.admin}
					<a
						class="admin"
						role="menuitem"
						tabindex="-1"
						href={resolve('/admin')}
						onclick={closeMenu}
					>
						<span class="label">Admin Backend</span>
						<Icon name="shield" size={18} />
					</a>
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	.anchor {
		position: relative;
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.trigger {
		position: relative;
		display: flex;
		flex: 0 0 auto;
		width: 40px;
		height: 40px;
		padding: 0;
		border: 2px solid var(--bg-card);
		border-radius: var(--bg-radius-pill);
		background: none;
		cursor: pointer;
		aspect-ratio: 1;
		box-sizing: border-box;
	}
	.corner {
		position: absolute;
		top: -6px;
		right: -6px;
		pointer-events: none;
	}
	.trigger :global(.bg-avatar) {
		width: 100%;
		height: 100%;
		aspect-ratio: 1;
	}
	.trigger:focus-visible,
	.menu-toggle:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.menu-toggle {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink-2);
		cursor: pointer;
	}
	.popover {
		position: absolute;
		top: calc(100% + 12px);
		right: 0;
		z-index: 60;
		box-sizing: border-box;
		width: 256px;
		max-height: calc(100dvh - 96px);
		overflow-y: auto;
		overscroll-behavior: contain;
		scrollbar-width: none;
		border-radius: 20px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
	}
	.menu {
		--item-pad-block: 6px;
		--item-pad-inline: 12px;
		display: flex;
		flex-direction: column;
		padding: var(--item-pad-block);
		outline: none;
	}
	.popover::-webkit-scrollbar {
		display: none;
	}
	.section {
		display: flex;
		flex-direction: column;
	}
	.section::before,
	.rule {
		height: 1px;
		margin: var(--item-pad-block) var(--item-pad-inline);
		background: var(--bg-hairline);
		content: '';
	}
	.item {
		display: flex;
		align-items: center;
		gap: 10px;
		box-sizing: border-box;
		width: 100%;
		min-height: 32px;
		padding: var(--item-pad-block) var(--item-pad-inline);
		border: 0;
		border-radius: 14px;
		background: transparent;
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		font-size: 14px;
		line-height: 20px;
		text-align: left;
		text-decoration: none;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.item:hover,
	.item:focus-visible {
		background: var(--bg-sunken);
	}
	.item:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.item :global(.bg-avatar) {
		width: 20px;
		height: 20px;
		font-size: 9px;
	}
	.label {
		flex: 1 1 auto;
		min-width: 0;
	}
	.count {
		min-width: 20px;
		padding: 0 7px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		font-size: 12px;
		line-height: 20px;
		font-variant-numeric: tabular-nums;
		text-align: center;
	}
	.item:hover .count,
	.item:focus-visible .count {
		background: var(--bg-card);
	}
	.theme-row {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 0 0 var(--item-pad-inline);
		font-size: 14px;
	}
	.theme {
		display: flex;
		gap: 2px;
		padding: 2px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
	}
	.theme-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 28px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink-3);
		cursor: pointer;
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.theme-btn.on {
		background: var(--bg-primary);
		color: var(--bg-on-primary);
	}
	.admin {
		display: flex;
		align-items: center;
		gap: 10px;
		box-sizing: border-box;
		width: 100%;
		min-height: 36px;
		margin-top: var(--item-pad-block);
		padding: var(--item-pad-block) var(--item-pad-inline);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		color: var(--bg-on-primary);
		font-family: var(--bg-sans);
		font-size: 14px;
		font-weight: 500;
		line-height: 20px;
		text-decoration: none;
		cursor: pointer;
		transition: opacity var(--bg-hover-time) var(--bg-hover-ease);
	}
	.admin:hover {
		opacity: 0.88;
	}
	.admin:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.theme-btn:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.item:active :global(.icon),
		.theme-btn:active :global(.icon) {
			transform: scale(0.82);
		}
		.theme-btn.on :global(.icon) {
			animation: theme-pop 0.5s var(--spring-bouncy, ease-out);
		}
	}
	@keyframes theme-pop {
		from {
			transform: scale(0.5) rotate(-40deg);
		}
	}
</style>
