<script lang="ts">
	import Button from '#lib/brand/components/Button.svelte';
	import type { Snippet } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { mainNav, NAV, navAlerts, type NavKey } from '#lib/content/navigation.ts';
	import { openSettings } from '#lib/ui/settingsOverlay.svelte.ts';
	import { useClerkContext } from 'svelte-clerk/client';
	import { openAuth, openAuthFromLink } from '#lib/auth/authOverlay.svelte.ts';
	import { openFeedback } from '#lib/feedback/feedbackOverlay.svelte.ts';
	import { motionMs, popIn, popOut } from '#lib/ui/motion.ts';
	import {
		notificationsOverlay,
		openNotificationsInstead
	} from '#lib/ui/notificationsOverlay.svelte.ts';
	import type { Search } from '#lib/stays/types.ts';
	import Icon from '#lib/components/Icon.svelte';
	import ProfileMenu from '#lib/components/ProfileMenu.svelte';
	import { notificationState } from '#lib/notifications/notificationState.svelte.ts';
	import NotificationBadge from '#lib/components/NotificationBadge.svelte';
	import { hostState } from '#lib/stays/hostState.svelte.ts';
	import SearchBar from '#lib/components/SearchBar.svelte';
	import SearchGoo from '#lib/components/SearchGoo.svelte';
	import SearchSheet from '#lib/components/SearchSheet.svelte';
	import { takeDescribedSearch } from '#lib/stays/smartSearch.svelte.ts';
	import { loadSmartSearchFlag } from '#lib/stays/smartSearchFlag.svelte.ts';
	import BurgerIcon from '#lib/components/BurgerIcon.svelte';
	import { morph } from '#lib/ui/morph.ts';
	import { tintRoot } from '#lib/ui/rootTint.ts';
	import Stamp from '#lib/components/Stamp.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';

	interface Props {
		search?: Search | null;
		placement?: 'sticky' | 'fixed';
		hidden?: boolean;
		tucked?: boolean;
		searchHidden?: boolean;
		hideOnMobile?: boolean;
		overlay?: boolean;
		clearOver?: HTMLElement;
		statusTint?: string | null;
		back?: boolean;
		backHome?: boolean;
		contained?: boolean;
		detailed?: boolean;
		below?: Snippet;
		belowHidden?: boolean;
		raised?: boolean;
		mobileQuery?: string;
		onsearch?: (event: SubmitEvent) => void;
		onclear?: () => void;
		onfilters?: () => void;
		filterCount?: number;
		center?: Snippet;
		condense?: boolean;
		gate?: Gate | null;
	}

	interface Gate {
		links: { label: string; href: string }[];
		signedIn: boolean;
		onstart: () => void;
		onsignout: () => void;
	}

	interface MenuLink {
		label: string;
		href: string;
		key?: NavKey;
	}

	const SCROLL_SOLID_PX = 24;
	const DROP_RADIUS_PX = 28;
	const SCRIM_DELAY_MS = 220;
	const LOGO_DRAW_PACE = 1.5;
	const DEFAULT_MOBILE_QUERY = '(max-width: 720px)';

	let {
		search = null,
		placement = 'sticky',
		hidden = false,
		tucked = false,
		searchHidden = false,
		hideOnMobile = false,
		overlay = false,
		clearOver,
		statusTint = null,
		back = false,
		backHome = false,
		contained = false,
		detailed = false,
		below,
		belowHidden = false,
		raised = false,
		mobileQuery = DEFAULT_MOBILE_QUERY,
		onsearch,
		onclear,
		onfilters,
		filterCount = 0,
		center,
		condense = false,
		gate: givenGate = null
	}: Props = $props();

	function submitSearch(event: SubmitEvent) {
		if (search && takeDescribedSearch(event, search)) return;
		onsearch?.(event);
	}

	$effect(() => {
		if (search) void loadSmartSearchFlag();
	});

	const ctx = useClerkContext();
	const signedIn = $derived(Boolean(ctx.auth.userId));
	const closed = $derived(page.data.locked === true || page.data.visitor?.waitlisted === true);
	const closedGate = $derived<Gate>({
		links: [],
		signedIn,
		onstart: () => void goto(resolve('/early-access')),
		onsignout: () => void ctx.clerk?.signOut({ redirectUrl: resolve('/early-access') })
	});
	const gate = $derived(givenGate ?? (closed ? closedGate : null));

	const MENU_LINKS = [
		{ label: 'List on Better Guests', href: resolve('/hosting/new') },
		{ label: 'Visit help center', href: resolve('/help') }
	];
	let narrow = $state<boolean | null>(null);
	const mobile = $derived(narrow === true);
	let startButton = $state<HTMLButtonElement>();
	let miniSearch = $state<HTMLDivElement>();
	let flowing = $state(false);
	let scrolled = $state(false);
	let bar = $state<HTMLElement>();
	let menuOpen = $state(false);
	let flipping = $state(false);
	let returning = $state(false);
	const open = $derived(search?.state.open ?? null);
	const barHidden = $derived(tucked || (hidden && !mobile));
	const expanded = $derived(!barHidden && !searchHidden && !mobile && open !== null);
	const sheetOpen = $derived(mobile && open !== null);
	const menuVisible = $derived(mobile && menuOpen);
	const waiting = $derived(notificationState.unread + notificationState.messages);
	const alerts = $derived(
		navAlerts(notificationState.items, notificationState.messages, notificationState.unread)
	);
	const signedInSections = $derived([
		{ title: 'Main', links: mainNav(hostState.hosting) },
		{ title: 'Account', links: [NAV.notifications, NAV.help] }
	]);
	const menuSections = $derived<{ title: string; links: MenuLink[] }[]>(
		!gate && signedIn ? signedInSections : [{ title: '', links: gate ? gate.links : MENU_LINKS }]
	);
	const menuSignedIn = $derived(gate ? gate.signedIn : signedIn);
	const condensed = $derived(condense && scrolled && !menuOpen);
	const overPhoto = $derived(overlay && !scrolled && !menuOpen);
	const hasSearch = $derived(
		Boolean(search && (search.state.where || search.whenText || search.whoText))
	);
	const typedWhere = $derived(search?.state.where ?? '');
	const startLabel = $derived(typedWhere === '' ? 'Start your search' : typedWhere);

	$effect(() => {
		const query = matchMedia(mobileQuery);
		narrow = query.matches;
		const update = (event: MediaQueryListEvent) => {
			narrow = event.matches;
		};
		query.addEventListener('change', update);
		return () => {
			query.removeEventListener('change', update);
		};
	});

	$effect(() => {
		if (!mobile) menuOpen = false;
	});

	$effect(() => {
		const banner = clearOver;
		const update = () => {
			scrolled = banner
				? banner.getBoundingClientRect().bottom <= (bar?.offsetHeight ?? 0)
				: window.scrollY > SCROLL_SOLID_PX;
		};
		update();
		window.addEventListener('scroll', update, { passive: true });
		window.addEventListener('resize', update);
		return () => {
			window.removeEventListener('scroll', update);
			window.removeEventListener('resize', update);
		};
	});

	$effect(() => {
		document.documentElement.style.overflow = sheetOpen || menuVisible ? 'hidden' : '';
		return () => {
			document.documentElement.style.overflow = '';
		};
	});

	$effect(() => {
		if (sheetOpen) return tintRoot('var(--bg-ground)');
	});

	function startFlip() {
		flipping = true;
	}

	function endFlip() {
		flipping = false;
	}

	function goBack() {
		if (backHome) void goto(resolve('/'));
		else if (window.history.length > 1) window.history.back();
		else window.location.assign(resolve('/'));
	}

	function closeOnOutsideClick(event: PointerEvent) {
		const target = event.target;
		if (!search || !(target instanceof Element) || !target.isConnected) return;
		if (!target.closest('[data-search-host]')) search.closePanel();
	}

	function closeOnEscape(event: KeyboardEvent) {
		if (event.key !== 'Escape' || notificationsOverlay.open) return;
		search?.closePanel();
		menuOpen = false;
	}

	function startSearch() {
		menuOpen = false;
		search?.openPanel('where');
	}

	async function logOut() {
		menuOpen = false;
		if (gate) gate.onsignout();
		else await ctx.clerk?.signOut({ redirectUrl: '/' });
	}

	function signIn() {
		menuOpen = false;
		if (gate) gate.onstart();
		else openAuth();
	}
</script>

{#snippet filterButton()}
	<button
		type="button"
		class="filter-btn"
		aria-label="Filters{filterCount ? `, ${filterCount} active` : ''}"
		onclick={onfilters}
	>
		<Icon name="sliders" size={20} />
		{#if filterCount}
			<span class="filter-badge" aria-hidden="true">{filterCount}</span>
		{/if}
	</button>
{/snippet}

<svelte:window onpointerdown={closeOnOutsideClick} onkeydown={closeOnEscape} />

<svelte:head>
	{#if statusTint && mobile && overPhoto && !sheetOpen}
		<meta name="theme-color" content={statusTint} />
	{/if}
</svelte:head>

{#if search && mobile}
	<SearchSheet
		{search}
		open={sheetOpen}
		from={() => startButton}
		onclosed={() => (returning = true)}
		onsearch={submitSearch}
	/>
{/if}
{#if expanded}
	<div
		class="scrim"
		aria-hidden="true"
		in:fade={{ delay: motionMs(SCRIM_DELAY_MS), duration: motionMs(260), easing: cubicOut }}
		out:fade={{ duration: motionMs(160), easing: cubicOut }}
	></div>
{/if}

<header
	bind:this={bar}
	class="site-bar"
	class:fixed={placement === 'fixed'}
	class:hidden={barHidden}
	class:expanded
	class:over-photo={overPhoto}
	class:flat={!scrolled}
	class:hide-mobile={hideOnMobile}
	class:no-search={!search}
	class:gated={Boolean(gate)}
	class:wide-search={mobileQuery !== DEFAULT_MOBILE_QUERY}
	class:has-center={center}
	class:condensed
	class:contained
	class:raised
	inert={barHidden}
>
	<div class="site-row" class:has-back={back} class:detailed>
		{#if back}
			<button type="button" class="back" aria-label="Back" onclick={goBack}>
				<Icon name="back" size={22} />
			</button>
		{/if}
		<a
			class="brand"
			class:flipping
			href={resolve('/')}
			onpointerenter={startFlip}
			onfocus={startFlip}
		>
			<span class="coin"><Stamp size={30} color="currentColor" stamping={flipping} /></span>
			<span class="wordmark"
				><Wordmark drawing={flipping} pace={LOGO_DRAW_PACE} ondrawend={endFlip} /></span
			>
		</a>
		{#if search}
			{#if narrow !== false}
				<button
					type="button"
					class="start-search"
					class:returning
					bind:this={startButton}
					onclick={startSearch}
					onanimationend={() => (returning = false)}
				>
					{#if detailed}
						<span class="summary">
							<span class="summary-where">{typedWhere || 'Homes nearby'}</span>
							<span class="summary-rest"
								>{search.whenText || 'Anytime'} · {search.whoText || 'Add guests'}</span
							>
						</span>
					{:else}
						<Icon name="search" size="lh" />
						<span>{startLabel}</span>
					{/if}
				</button>
			{/if}
			{#if narrow !== true}
				<div
					class="mini-search"
					bind:this={miniSearch}
					class:away={searchHidden}
					role="group"
					aria-label="Edit search"
					data-search-host
					inert={searchHidden || expanded}
				>
					{#if onfilters}
						{@render filterButton()}
						<span class="rule"></span>
					{/if}
					<button
						type="button"
						class="mini-seg strong"
						onclick={() => {
							search.openPanel('where');
						}}
					>
						{search.state.where || 'Anywhere'}
					</button>
					<span class="rule"></span>
					<button
						type="button"
						class="mini-seg strong"
						onclick={() => {
							search.openPanel('when');
						}}
					>
						{search.whenText || 'Anytime'}
					</button>
					<span class="rule"></span>
					<button
						type="button"
						class="mini-seg muted"
						onclick={() => {
							search.openPanel('who');
						}}
					>
						{search.whoText || 'Add guests'}
					</button>
					{#if onclear && hasSearch}
						<button
							type="button"
							class="mini-clear"
							onclick={onclear}
							transition:fly={{ x: -8, duration: motionMs(220), easing: cubicOut }}>Clear</button
						>
					{/if}
					<Button href="/map" size="md" class="dot">
						{#snippet leading()}<Icon name="search" size="lh" />{/snippet}
						Search
					</Button>
				</div>
				{#if expanded}
					<div
						class="search-drop morph"
						role="presentation"
						data-search-host
						onsubmit={submitSearch}
						transition:morph={{
							from: () => miniSearch,
							radius: DROP_RADIUS_PX
						}}
						onintrostart={() => (flowing = true)}
						onintroend={() => (flowing = false)}
						onoutrostart={() => (flowing = true)}
					>
						<SearchGoo {flowing} />
						<div class="morph-body">
							<SearchBar {search} />
						</div>
					</div>
				{/if}
			{/if}
		{/if}
		{#if center}
			<div class="center" class:under-menu={menuVisible}>{@render center()}</div>
		{/if}
		<div class="row-actions">
			{#if gate}
				{#if gate.signedIn}
					<button type="button" class="sign-in" onclick={gate.onsignout}>Log out</button>
				{/if}
			{:else if signedIn}
				<ProfileMenu />
			{:else}
				<a
					class="sign-in"
					href={resolve('/sign-in/[...rest]', { rest: '' })}
					onclick={openAuthFromLink}
					aria-label="Log in"
				>
					<span class="sign-in-label">Log in</span>
					<span class="sign-in-icon" aria-hidden="true"><Icon name="profile" size={20} /></span>
				</a>
			{/if}
		</div>
		{#if detailed && onfilters}
			<div class="row-filter">{@render filterButton()}</div>
		{/if}
		<button
			type="button"
			class="menu-btn"
			aria-label={menuOpen ? 'Close menu' : waiting ? `Open menu, ${waiting} new` : 'Open menu'}
			aria-expanded={menuOpen}
			onclick={() => {
				menuOpen = !menuOpen;
			}}
		>
			<BurgerIcon open={menuOpen} />
			{#if !menuOpen}
				<span class="corner" aria-hidden="true"><NotificationBadge count={waiting} /></span>
			{/if}
		</button>
	</div>
	{#if below}
		<div
			class="below"
			class:folded={belowHidden}
			class:under-menu={menuVisible}
			inert={belowHidden}
		>
			{@render below()}
		</div>
	{/if}
</header>

{#if menuVisible}
	<nav class="mobile-menu" aria-label="Menu" in:popIn out:popOut>
		<div class="menu-links">
			{#if !gate && signedIn}
				<button
					type="button"
					style:--i={0}
					onclick={() => {
						menuOpen = false;
						openFeedback(page.url.pathname);
					}}>Send feedback</button
				>
			{/if}
			{#each menuSections as section, index (section.title)}
				<div
					class="menu-group"
					class:ruled={section.title}
					role={section.title ? 'group' : undefined}
					aria-label={section.title || undefined}
					style:--i={index + 1}
				>
					{#each section.links as link (link.label)}
						<!-- eslint-disable svelte/no-navigation-without-resolve -->
						<a
							href={link.href}
							onclick={(event) => {
								if (link.href === resolve('/notifications')) openNotificationsInstead(event);
								if (!event.defaultPrevented) menuOpen = false;
							}}
						>
							{link.label}
							<NotificationBadge count={link.key ? (alerts[link.key] ?? 0) : 0} />
						</a>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
					{/each}
					{#if section.title === 'Account'}
						<button
							type="button"
							onclick={() => {
								menuOpen = false;
								openSettings('profile');
							}}>Settings</button
						>
					{/if}
				</div>
			{/each}
		</div>
		{#if menuSignedIn}
			<button
				type="button"
				class="menu-cta log-out"
				onclick={() => {
					void logOut();
				}}>Log out</button
			>
		{:else}
			<Button size="md" class="menu-cta" onclick={signIn}
				>{gate ? 'Create account' : 'Sign in or sign up'}</Button
			>
		{/if}
	</nav>
{/if}

<style>
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 19;
		-webkit-backdrop-filter: blur(10px);
		backdrop-filter: blur(10px);
	}
	.site-bar {
		position: sticky;
		top: 0;
		z-index: 20;
		box-sizing: border-box;
		align-self: stretch;
		width: 100%;
		padding: 12px var(--bg-page-x);
		background: var(--bg-ground);
		box-shadow: 0 1px 0 var(--bg-hairline);
		transition:
			background-color 360ms cubic-bezier(0.2, 0.8, 0.2, 1),
			opacity 360ms cubic-bezier(0.2, 0.8, 0.2, 1),
			translate 320ms cubic-bezier(0.2, 0.8, 0.2, 1),
			padding 320ms cubic-bezier(0.2, 0.8, 0.2, 1),
			box-shadow 320ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.site-bar.fixed {
		position: fixed;
		right: 0;
		left: 0;
	}
	.site-bar.hidden {
		opacity: 0;
		pointer-events: none;
		translate: 0 -100%;
	}
	.site-bar.flat:not(.expanded) {
		box-shadow: 0 1px 0 transparent;
	}
	.site-bar.raised:not(.expanded) {
		box-shadow: var(--bg-shadow-raised);
	}
	.site-row {
		position: relative;
		min-height: 56px;
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 16px;
	}
	.contained .site-row {
		max-width: var(--bg-content-max);
		margin-inline: auto;
	}
	.no-search .site-row {
		grid-template-columns: auto auto;
		justify-content: space-between;
	}
	.has-center .site-row {
		grid-template-columns: 1fr auto 1fr;
	}
	.center {
		position: relative;
		z-index: 1;
		display: flex;
		grid-column: 2;
		justify-content: center;
		min-width: 0;
		transform: translateZ(0);
	}
	.center.under-menu,
	.site-bar .below.under-menu {
		display: none;
	}
	.brand {
		display: flex;
		grid-column: 1;
		align-items: center;
		justify-self: start;
		gap: 10px;
		color: var(--bg-accent);
		text-decoration: none;
		user-select: none;
		-webkit-user-select: none;
	}
	.coin {
		display: flex;
	}
	.wordmark {
		display: flex;
		font-size: 26px;
		color: var(--bg-accent);
		user-select: none;
		-webkit-user-select: none;
	}
	.sign-in-icon {
		display: none;
	}
	@media (min-width: 721px) and (max-width: 1060px) {
		.sign-in {
			justify-content: center;
			width: 40px;
			height: 40px;
			padding: 0;
		}
		.sign-in-label {
			display: none;
		}
		.sign-in-icon {
			display: flex;
		}
		.brand {
			justify-content: center;
			box-sizing: border-box;
			width: 40px;
			height: 40px;
			border: 1px solid var(--bg-secondary-border);
			border-radius: var(--bg-radius-pill);
			background: var(--bg-card);
			transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
		}
		.brand:hover {
			background: var(--bg-sunken);
		}
		.wordmark {
			display: none;
		}
	}
	.back {
		display: none;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
	}
	.back:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.menu-btn {
		position: relative;
		display: none;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
	}
	.menu-btn:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.mobile-menu {
		position: fixed;
		inset: 0;
		z-index: 19;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 24px;
		box-sizing: border-box;
		padding: calc(81px + 24px) 24px calc(108px + env(safe-area-inset-bottom));
		background: var(--bg-ground);
		overflow-y: auto;
		overscroll-behavior: contain;
		scrollbar-width: none;
	}
	.mobile-menu::-webkit-scrollbar {
		display: none;
	}
	.menu-links {
		--item-pad-block: 10px;
		display: flex;
		flex-direction: column;
	}
	.menu-group {
		display: flex;
		flex-direction: column;
	}
	.menu-group.ruled {
		margin-top: var(--item-pad-block);
		padding-top: var(--item-pad-block);
		border-top: 1px solid var(--bg-hairline);
	}
	.menu-btn .corner {
		position: absolute;
		top: 2px;
		right: 0;
		pointer-events: none;
	}
	.menu-links a {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.menu-links a,
	.menu-links button {
		padding: var(--item-pad-block) 0;
		border: 0;
		background: none;
		color: var(--bg-ink);
		font: inherit;
		font-size: 17px;
		font-weight: 500;
		line-height: 24px;
		text-align: left;
		text-decoration: none;
		cursor: pointer;
	}
	.mobile-menu :global(.menu-cta) {
		flex-shrink: 0;
		font-weight: 600;
	}
	.menu-cta.log-out {
		flex-shrink: 0;
		height: 48px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		font: inherit;
		font-size: 15px;
		font-weight: 600;
		cursor: pointer;
		background: transparent;
		color: var(--bg-error);
		box-shadow: inset 0 0 0 1.5px var(--bg-error);
		transition: background-color var(--motion-fast) var(--ease-out);
	}
	.menu-cta.log-out:active {
		background: color-mix(in srgb, var(--bg-error) 12%, transparent);
	}
	.back,
	.menu-btn {
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	@media (hover: hover) {
		.back:hover,
		.menu-btn:hover {
			background: var(--bg-sunken);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.back:active {
			scale: 0.9;
		}
		.menu-links > * {
			animation: menu-item-in var(--spring-smooth-time) var(--spring-smooth) both;
			animation-delay: calc(90ms + var(--i, 0) * 55ms);
		}
		.mobile-menu :global(.menu-cta) {
			animation: menu-item-in var(--spring-smooth-time) var(--spring-smooth) both;
			animation-delay: 340ms;
		}
	}
	@keyframes menu-item-in {
		from {
			opacity: 0;
			transform: translateY(-18px);
		}
	}
	.row-actions {
		display: flex;
		grid-column: 3;
		align-items: center;
		justify-self: end;
		gap: 10px;
	}
	.no-search .row-actions {
		grid-column: 2;
	}
	.no-search.has-center .row-actions {
		grid-column: 3;
	}
	.sign-in {
		display: flex;
		box-sizing: border-box;
		align-items: center;
		height: 46px;
		padding: 0 22px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font-size: 14px;
		font-weight: 500;
		font-family: inherit;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
	}
	.brand:focus-visible,
	.sign-in:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.mini-search {
		transition:
			opacity 320ms cubic-bezier(0.2, 0.8, 0.2, 1),
			translate 320ms cubic-bezier(0.2, 0.8, 0.2, 1),
			scale 320ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.site-bar:not(.flat) .mini-search,
	.site-bar:not(.flat) .start-search {
		scale: 0.9;
	}
	.mini-search.away {
		opacity: 0;
		pointer-events: none;
		translate: 0 -12px;
	}
	.mini-search {
		position: relative;
		display: flex;
		grid-column: 2;
		align-items: center;
		gap: 4px;
		box-sizing: border-box;
		height: 56px;
		padding: 0 5.5px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		font-size: 14px;
		white-space: nowrap;
	}
	.start-search {
		display: flex;
		grid-column: 2;
		align-items: center;
		justify-content: center;
		gap: 10px;
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		height: 56px;
		padding: 0 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		font-weight: 600;
		cursor: pointer;
	}
	.start-search span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.summary {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 18px;
	}
	.start-search .summary-rest {
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 400;
	}
	.row-filter,
	.below {
		display: none;
	}
	@media (prefers-reduced-motion: no-preference) {
		.below {
			transition:
				height 320ms var(--bg-card-ease),
				margin-top 320ms var(--bg-card-ease),
				opacity 220ms var(--bg-card-ease);
		}
	}
	.start-search:focus-visible,
	.mini-seg:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.mini-seg {
		max-width: 200px;
		height: 44px;
		padding: 0 16px;
		overflow: hidden;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: inherit;
		font: inherit;
		text-overflow: ellipsis;
		cursor: pointer;
		transition:
			background-color 220ms var(--ease-out),
			border-color 220ms var(--ease-out),
			color 220ms var(--ease-out),
			box-shadow 220ms var(--ease-out);
	}
	.strong {
		font-weight: 500;
	}
	.muted {
		color: var(--bg-ink-3);
	}
	.filter-btn {
		position: relative;
		display: inline-flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
	}
	.filter-btn:hover {
		background: var(--bg-sunken);
	}
	.filter-btn:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.filter-badge {
		position: absolute;
		top: 0;
		right: 0;
		min-width: 18px;
		height: 18px;
		padding: 0 5px;
		box-sizing: border-box;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		color: var(--bg-on-primary);
		font-size: 11px;
		font-weight: 600;
		line-height: 18px;
		text-align: center;
	}
	.mini-search > .rule {
		margin-inline: 4px;
	}
	.rule {
		flex: 0 0 auto;
		width: 1px;
		height: 22px;
		background: var(--bg-hairline);
	}
	.mini-clear {
		position: absolute;
		top: 50%;
		left: calc(100% + 12px);
		height: 36px;
		padding: 0 14px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
		translate: 0 -50%;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.mini-clear:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.over-photo .mini-clear {
		color: #ffffff;
	}
	@media (hover: hover) {
		.mini-clear:hover {
			background: var(--bg-sunken);
		}
		.over-photo .mini-clear:hover {
			background: rgba(255, 255, 255, 0.16);
		}
	}
	.mini-search :global(.bg-button.dot) {
		height: 44px;
		padding: 0 18px;
		font-size: 14px;
	}
	.search-drop {
		--search-gap: 12px;
		position: absolute;
		top: 0;
		left: 50%;
		z-index: 1;
		width: min(640px, 100vw - 32px);
		translate: -50% 0;
	}

	@media (hover: hover) {
		.mini-seg:hover {
			background: color-mix(in srgb, var(--bg-ink) 7%, transparent);
		}
		.sign-in:hover {
			background: var(--bg-sunken);
			border-color: var(--bg-ink-3);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.sign-in {
			transition:
				transform var(--spring-bouncy-time) var(--spring-bouncy),
				background-color 220ms var(--ease-out),
				border-color 220ms var(--ease-out);
		}
		.sign-in:active {
			transform: scale(0.94);
			transition-duration: 80ms;
		}
	}

	.site-bar.over-photo {
		background-color: transparent;
		box-shadow: 0 1px 0 transparent;
	}
	.over-photo .back,
	.over-photo .menu-btn,
	.over-photo .brand,
	.over-photo .wordmark {
		color: #ffffff;
	}
	@media (max-width: 720px) {
		.site-bar:not(.wide-search) .mini-search {
			display: none;
		}
	}
	@media (min-width: 721px) {
		.site-bar:not(.wide-search) .start-search {
			display: none;
		}
	}
	@media (max-width: 899px) {
		.site-bar.wide-search .mini-search {
			display: none;
		}
	}
	@media (min-width: 900px) {
		.site-bar.wide-search .start-search {
			display: none;
		}
	}
	.over-photo .mini-search {
		padding-inline: 4.5px;
		border: 1px solid rgba(255, 255, 255, 0.22);
		background: rgba(255, 255, 255, 0.14);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.25),
			0 8px 24px -8px rgba(0, 0, 0, 0.35);
		color: #ffffff;
		backdrop-filter: blur(18px) saturate(1.4);
	}
	.over-photo .mini-search .muted {
		color: rgba(255, 255, 255, 0.78);
	}
	.over-photo .mini-search .rule {
		background: rgba(255, 255, 255, 0.25);
	}
	@media (min-width: 721px) {
		.site-bar.over-photo {
			padding-inline: calc(var(--bg-page-x) + 24px);
		}
	}
	.over-photo .start-search {
		border-color: transparent;
		background: #ffffff;
		color: #1f1b16;
	}
	.brand,
	.menu-btn,
	.start-search {
		transition:
			color 360ms var(--ease-out),
			background-color 360ms var(--ease-out),
			border-color 360ms var(--ease-out),
			box-shadow 360ms var(--ease-out),
			scale 320ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	@media (prefers-reduced-motion: no-preference) {
		.site-bar.flat .start-search {
			transition:
				color 360ms var(--ease-out),
				background-color 360ms var(--ease-out),
				border-color 360ms var(--ease-out),
				box-shadow 360ms var(--ease-out),
				scale 640ms cubic-bezier(0.33, 0, 0.2, 1);
		}
		.site-bar .start-search.returning {
			animation: search-return 520ms cubic-bezier(0.33, 0, 0.2, 1) both;
		}
	}
	@keyframes search-return {
		from {
			opacity: 0.6;
			transform: scale(0.94);
		}
	}

	@media (min-width: 721px) {
		.site-bar.gated .site-row {
			grid-template-columns: 1fr auto 1fr;
		}
		.site-bar.gated .brand {
			grid-column: 2;
			justify-self: center;
			width: auto;
			border-color: transparent;
			background: transparent;
		}
		.site-bar.gated .wordmark {
			display: flex;
		}
		.site-bar.gated .row-actions {
			grid-column: 3;
		}
	}

	@media (max-width: 720px) {
		.site-bar.hide-mobile {
			display: none;
		}
		.site-bar {
			padding: 12px;
		}
		.site-row,
		.no-search .site-row {
			display: flex;
			justify-content: flex-start;
			gap: 8px;
		}
		.site-row.has-back:has(.start-search) .brand,
		.row-actions,
		.wordmark {
			display: none;
		}
		.no-search .wordmark {
			display: block;
			font-size: 24px;
		}
		.no-search .site-row {
			display: grid;
			grid-template-columns: 1fr auto 1fr;
			align-items: center;
		}
		.no-search .brand {
			grid-column: 2;
			justify-self: center;
			width: auto;
		}
		.no-search .back {
			grid-column: 1;
			justify-self: start;
		}
		.no-search .menu-btn {
			grid-column: 3;
			justify-self: end;
			margin-left: 0;
		}
		.menu-btn {
			display: flex;
			margin-left: auto;
		}
		.start-search + .row-actions + .menu-btn {
			margin-left: 0;
		}
		.brand {
			flex: 0 0 auto;
			justify-content: center;
			width: 44px;
			height: 44px;
		}
		.back {
			display: flex;
			flex: 0 0 auto;
		}
		.start-search {
			flex: 1 1 auto;
		}
		.center {
			grid-column: 1 / -1;
			grid-row: 2;
		}
		.row-filter {
			display: flex;
		}
		.site-row.detailed .menu-btn {
			display: none;
		}
		.below {
			display: block;
			height: 40px;
			margin: 10px -12px 0;
			overflow: hidden;
		}
		.below.folded {
			height: 0;
			margin-top: 0;
			opacity: 0;
		}
	}
	@media (min-width: 721px) and (max-width: 1060px) {
		.over-photo .brand,
		.over-photo .brand:hover {
			border-color: transparent;
			background: transparent;
		}
	}
	.site-bar.condensed {
		background: transparent;
		box-shadow: none;
		pointer-events: none;
	}
	.condensed .brand,
	.condensed .row-actions,
	.condensed .menu-btn {
		visibility: hidden;
		opacity: 0;
	}
	.condensed .back {
		display: flex;
		grid-column: 1;
		grid-row: 1;
		justify-self: start;
		border: 1px solid var(--bg-glass-edge);
		background: var(--bg-glass);
		backdrop-filter: blur(22px) saturate(1.5);
		box-shadow: var(--bg-shadow-floating);
		pointer-events: auto;
	}
	.condensed .brand,
	.condensed .center,
	.condensed .row-actions {
		grid-row: 1;
	}
	.condensed .center :global(.bg-segmented) {
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		pointer-events: auto;
	}
	@media (max-width: 720px) {
		.condensed .center {
			grid-row: 2;
			translate: 0 calc(-50% - 30px);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.has-center .center {
			transition: translate 320ms cubic-bezier(0.2, 0.8, 0.2, 1);
		}
	}
</style>
