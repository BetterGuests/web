<script lang="ts">
	import { tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { wishlistsHref } from '#lib/stays/wishlistRoutes.ts';
	import type { ResolvedPathname } from '$app/types';
	import { useClerkContext } from 'svelte-clerk/client';
	import Icon from '#lib/components/Icon.svelte';
	import { adminState, refreshAdmin } from '#lib/auth/adminState.svelte.ts';
	import { openAuth } from '#lib/auth/authOverlay.svelte.ts';
	import { openHowItWorks } from '#lib/content/howItWorks.svelte.ts';
	import { tripsHref } from '#lib/stays/wishlistRoutes.ts';
	import { popIn, popOut } from '#lib/ui/motion.ts';

	type Style = 'bold' | 'icon' | 'promo' | 'plain' | 'action';

	interface Item {
		label: string;
		sub?: string;
		href?: ResolvedPathname;
		icon?: string;
		action?: 'login' | 'logout' | 'cashback' | 'verification' | 'disputes';
		style: Style;
	}

	interface Props {
		variant?: 'popover' | 'sheet';
		open?: boolean;
		ghost?: boolean;
	}

	let { variant = 'popover', open = $bindable(false), ghost = false }: Props = $props();

	const ctx = useClerkContext();
	const signedIn = $derived(Boolean(ctx.auth.userId));

	const SIGNED_OUT: Item[][] = [
		[
			{ label: 'Help Center', href: resolve('/[slug]', { slug: 'help' }), style: 'plain' },
			{
				label: 'Become a host',
				sub: 'List here. Already on Airbnb? Sync your calendar.',
				href: resolve('/[slug]', { slug: 'host' }),
				style: 'promo'
			},
			{ label: 'How cashback works', action: 'cashback', style: 'plain' },
			{ label: 'How verification works', action: 'verification', style: 'plain' },
			{ label: 'How disputes get resolved', action: 'disputes', style: 'plain' },
			{ label: 'Trust & safety', href: resolve('/[slug]', { slug: 'trust' }), style: 'plain' }
		],
		[{ label: 'Log in or sign up', action: 'login', style: 'action' }]
	];

	const SIGNED_IN: Item[][] = [
		[
			{ label: 'Wishlists', href: wishlistsHref(), icon: 'bookmark', style: 'bold' },
			{ label: 'Trips', href: tripsHref(), icon: 'cal', style: 'bold' },
			{
				label: 'Messages',
				href: resolve('/messages'),
				icon: 'chat',
				style: 'bold'
			},
			{ label: 'Profile', href: resolve('/account'), icon: 'profile', style: 'bold' }
		],
		[
			{
				label: 'Notifications',
				href: resolve('/[slug]', { slug: 'notifications' }),
				icon: 'bell',
				style: 'icon'
			},
			{ label: 'Account settings', href: resolve('/account'), icon: 'gear', style: 'icon' },
			{
				label: 'Help Center',
				href: resolve('/[slug]', { slug: 'help' }),
				icon: 'help',
				style: 'icon'
			}
		],
		[
			{
				label: 'Become a host',
				sub: "It's easy to start hosting and earn extra income.",
				href: resolve('/[slug]', { slug: 'host' }),
				style: 'promo'
			}
		],
		[
			{ label: 'How cashback works', action: 'cashback', style: 'plain' },
			{ label: 'Refer a Host', href: resolve('/[slug]', { slug: 'refer' }), style: 'plain' },
			{ label: 'Find a co-host', href: resolve('/[slug]', { slug: 'co-host' }), style: 'plain' },
			{ label: 'Gift cards', href: resolve('/[slug]', { slug: 'gift-cards' }), style: 'plain' }
		],
		[{ label: 'Log out', action: 'logout', style: 'action' }]
	];

	const ADMIN_GROUP: Item[] = [
		{
			label: 'Verify homeowners',
			sub: 'Review proof of ownership',
			href: resolve('/admin/property-proofs'),
			icon: 'shield',
			style: 'icon'
		}
	];

	$effect(() => {
		void refreshAdmin(ctx.auth.userId);
	});

	const GHOST_LINKS: Item[] = [
		{ label: 'List on Better Guests', href: resolve('/[slug]', { slug: 'host' }), style: 'plain' },
		{ label: 'Win direct bookings', href: resolve('/[slug]', { slug: 'host' }), style: 'plain' },
		{ label: 'How cashback works', action: 'cashback', style: 'plain' },
		{ label: 'Visit help center', href: resolve('/[slug]', { slug: 'help' }), style: 'plain' }
	];

	const GHOST_SIGNED_OUT: Item[][] = [
		[{ label: 'Sign in or sign up', action: 'login', style: 'action' }],
		GHOST_LINKS
	];

	const signedInGroups = $derived(
		adminState.admin ? [...SIGNED_IN.slice(0, -1), ADMIN_GROUP, ...SIGNED_IN.slice(-1)] : SIGNED_IN
	);

	const groups = $derived(
		ghost ? (signedIn ? [GHOST_LINKS] : GHOST_SIGNED_OUT) : signedIn ? signedInGroups : SIGNED_OUT
	);

	let root = $state<HTMLElement>();
	let trigger = $state<HTMLButtonElement>();
	let menu = $state<HTMLElement>();
	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		if (variant !== 'sheet' || !dialog) return;
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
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
		await tick();
		if (fromKeyboard) focusItem(0);
		else menu?.focus();
	}

	function closeMenu() {
		open = false;
	}

	function closeAndRestoreFocus() {
		open = false;
		trigger?.focus();
	}

	function handleTriggerClick(event: MouseEvent) {
		if (open) closeMenu();
		else void openMenu(event.detail === 0);
	}

	function handleTriggerKey(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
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
		} else if (event.key === 'Escape' && variant === 'popover') {
			event.preventDefault();
			closeAndRestoreFocus();
		} else if (event.key === 'Tab' && variant === 'popover') {
			closeMenu();
		}
	}

	function handleWindowPointer(event: PointerEvent) {
		if (variant !== 'popover' || !open) return;
		const target = event.target;
		if (root && target instanceof Node && !root.contains(target)) closeMenu();
	}

	function handleBackdrop(event: MouseEvent) {
		if (event.target === dialog) closeMenu();
	}

	async function runAction(item: Item) {
		closeMenu();
		if (item.action === 'login') openAuth();
		else if (item.action === 'cashback') openHowItWorks('cashback');
		else if (item.action === 'verification') openHowItWorks('verification');
		else if (item.action === 'disputes') openHowItWorks('disputes');
		else if (item.action === 'logout') await ctx.clerk?.signOut({ redirectUrl: '/' });
	}
</script>

<svelte:window onpointerdown={handleWindowPointer} />

{#snippet entry(item: Item)}
	{#if item.href}
		<a class="item {item.style}" role="menuitem" tabindex="-1" href={item.href} onclick={closeMenu}>
			{@render content(item)}
		</a>
	{:else}
		<button
			class="item {item.style}"
			type="button"
			role="menuitem"
			tabindex="-1"
			onclick={() => {
				void runAction(item);
			}}
		>
			{@render content(item)}
		</button>
	{/if}
{/snippet}

{#snippet content(item: Item)}
	{#if item.icon}<Icon name={item.icon} size={22} />{/if}
	<span class="text">
		<span class="label">{item.label}</span>
		{#if item.sub}<span class="sub">{item.sub}</span>{/if}
	</span>
{/snippet}

{#snippet menuBody()}
	<div
		class="menu"
		class:sheet-menu={variant === 'sheet'}
		role="menu"
		aria-label="More"
		tabindex="-1"
		bind:this={menu}
		onkeydown={handleMenuKey}
	>
		{#each groups as group, index (index)}
			{#if index > 0}<div class="rule" role="separator"></div>{/if}
			{#each group as item (item.label)}
				{@render entry(item)}
			{/each}
		{/each}
	</div>
{/snippet}

{#if variant === 'popover'}
	<div class="anchor" bind:this={root}>
		<button
			class="trigger"
			class:ghost
			type="button"
			aria-label="More menu"
			aria-haspopup="menu"
			aria-expanded={open}
			bind:this={trigger}
			onclick={handleTriggerClick}
			onkeydown={handleTriggerKey}
		>
			{#if ghost}
				<span class="burger" aria-hidden="true">
					<span class="bar top"></span>
					<span class="bar mid"></span>
					<span class="bar bottom"></span>
				</span>
			{:else}
				<Icon name="menu" size={22} />
			{/if}
		</button>
		{#if open}
			<div class="popover" in:popIn out:popOut>
				{@render menuBody()}
			</div>
		{/if}
	</div>
{:else}
	<dialog
		class="sheet"
		bind:this={dialog}
		aria-label="More"
		onclose={() => (open = false)}
		onclick={handleBackdrop}
	>
		<div class="grabber" aria-hidden="true"></div>
		{@render menuBody()}
	</dialog>
{/if}

<style>
	:global(body:has(dialog.sheet[open])) {
		overflow: hidden;
	}

	.anchor {
		position: relative;
	}
	.trigger {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		cursor: pointer;
		user-select: none;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.trigger:hover,
	.trigger[aria-expanded='true'] {
		background: var(--bg-sunken);
	}
	.trigger:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.trigger.ghost {
		width: 40px;
		height: 40px;
	}
	.trigger.ghost {
		font-family: var(--bg-sans);
		font-size: 14px;
		font-weight: 500;
		line-height: normal;
	}
	.burger {
		--size: 1lh;
		--bar: 2px;
		--inset: 3px;
		--center: calc(var(--size) / 2 - var(--bar) / 2);
		--travel: calc(var(--center) - var(--inset));
		position: relative;
		display: block;
		width: var(--size);
		height: var(--size);
	}
	.bar {
		position: absolute;
		left: 0;
		display: block;
		width: 100%;
		height: var(--bar);
		border-radius: var(--bg-radius-pill);
		background: currentColor;
	}
	.bar.top {
		top: var(--inset);
	}
	.bar.mid {
		top: var(--center);
	}
	.bar.bottom {
		top: calc(var(--size) - var(--bar) - var(--inset));
	}
	.trigger.ghost[aria-expanded='true'] .bar.top {
		transform: translateY(var(--travel)) rotate(45deg);
	}
	.trigger.ghost[aria-expanded='true'] .bar.mid {
		opacity: 0;
		transform: scaleX(0);
	}
	.trigger.ghost[aria-expanded='true'] .bar.bottom {
		transform: translateY(calc(var(--travel) * -1)) rotate(-45deg);
	}
	@media (prefers-reduced-motion: no-preference) {
		.bar {
			transition:
				transform var(--spring-bouncy-time) var(--spring-bouncy),
				opacity 180ms var(--ease-out);
		}
		.trigger.ghost:active .burger {
			transform: scale(0.86);
		}
		.burger {
			transition: transform var(--spring-bouncy-time) var(--spring-bouncy);
		}
		.trigger.ghost:hover:not([aria-expanded='true']) .bar.top {
			transform: translateY(-1px);
		}
		.trigger.ghost:hover:not([aria-expanded='true']) .bar.bottom {
			transform: translateY(1px);
		}
	}
	.item.action {
		width: calc(100% - 16px);
		margin: 0 8px;
		border-radius: var(--bg-radius-input, 12px);
		background: var(--bg-sunken);
	}
	.popover {
		position: absolute;
		top: calc(100% + 10px);
		right: 0;
		z-index: 60;
		box-sizing: border-box;
		width: 300px;
		overflow: hidden;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
	}
	.menu {
		display: flex;
		flex-direction: column;
		padding: 8px 0;
		outline: none;
	}
	.rule {
		height: 1px;
		margin: 8px 0;
		background: var(--bg-hairline);
	}
	.item {
		display: flex;
		align-items: center;
		gap: 14px;
		box-sizing: border-box;
		width: 100%;
		min-height: 48px;
		padding: 12px 20px;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		font-size: 15px;
		font-weight: 400;
		line-height: 20px;
		text-align: left;
		text-decoration: none;
		cursor: pointer;
		user-select: none;
	}
	.item.bold .label,
	.item.promo .label {
		font-weight: 600;
	}
	.item:hover,
	.item:focus-visible {
		background: var(--bg-sunken);
	}
	.item:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.text {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.sub {
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 18px;
	}
	.item.promo {
		padding-block: 14px;
	}

	.sheet {
		box-sizing: border-box;
		width: 100%;
		max-width: none;
		max-height: 88dvh;
		margin: auto 0 0;
		padding: 0 0 calc(12px + env(safe-area-inset-bottom));
		overflow-y: auto;
		overscroll-behavior: contain;
		border: 0;
		border-radius: var(--bg-radius-sheet) var(--bg-radius-sheet) 0 0;
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow: var(--bg-shadow-floating);
	}
	.sheet::backdrop {
		background: rgba(21, 18, 15, 0.55);
	}
	.grabber {
		width: 40px;
		height: 4px;
		margin: 10px auto 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-hairline);
	}
	.sheet-menu .item {
		min-height: 52px;
		padding-inline: 24px;
	}

	.sheet {
		--dur: var(--motion-base);
		--ease: var(--ease-in);
		transition:
			transform var(--dur) var(--ease),
			opacity var(--dur) var(--ease),
			overlay var(--dur) allow-discrete,
			display var(--dur) allow-discrete;
	}
	.sheet[open] {
		--dur: var(--spring-sheet-time);
		--ease: var(--spring-sheet);
	}
	.sheet::backdrop {
		opacity: 0;
		transition:
			opacity var(--motion-fast) var(--ease-in),
			overlay var(--motion-fast) allow-discrete,
			display var(--motion-fast) allow-discrete;
	}
	.sheet[open]::backdrop {
		opacity: 1;
		transition:
			opacity var(--motion-base) var(--ease-out),
			overlay var(--motion-base) allow-discrete,
			display var(--motion-base) allow-discrete;
	}
	@starting-style {
		.sheet[open]::backdrop {
			opacity: 0;
		}
	}
	.item {
		transition: background-color var(--motion-fast) var(--ease-out);
	}

	@media (prefers-reduced-motion: no-preference) {
		.popover {
			transform-origin: top right;
		}
		.sheet {
			box-shadow:
				var(--bg-shadow-floating),
				0 48px 0 0 var(--bg-card);
		}
		.sheet:not([open]) {
			transform: translateY(100%);
		}
		@starting-style {
			.sheet[open] {
				transform: translateY(100%);
			}
		}
		.popover .item,
		.sheet[open] .item {
			animation: bg-menu-row-in var(--motion-fast) var(--ease-out) var(--row-delay, 0ms) backwards;
		}
		.menu > :nth-child(2) {
			--row-delay: var(--motion-stagger);
		}
		.menu > :nth-child(3) {
			--row-delay: calc(var(--motion-stagger) * 2);
		}
		.menu > :nth-child(4) {
			--row-delay: calc(var(--motion-stagger) * 3);
		}
		.menu > :nth-child(n + 5) {
			--row-delay: calc(var(--motion-stagger) * 4);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sheet {
			opacity: 0;
		}
		.sheet[open] {
			opacity: 1;
		}
		@starting-style {
			.sheet[open] {
				opacity: 0;
			}
		}
	}
</style>
