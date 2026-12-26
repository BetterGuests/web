<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import { page } from '$app/state';
	import { onNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { watchKeyboardViewport } from '#lib/ui/keyboardViewport.ts';
	import favicon from '#lib/assets/favicon.svg';
	import '#lib/brand/tokens.css';
	import '#lib/ui/motion.css';
	import '#lib/ui/leather.css';
	import '#lib/ui/state-fill.css';
	import '#lib/ui/focus-ring.css';
	import '#lib/ui/status-bleed.css';
	import { ClerkProvider } from 'svelte-clerk';
	import { setApiBaseUrl } from '#lib/api/api.ts';
	import AuthCelebration from '#lib/components/AuthCelebration.svelte';
	import AuthOverlay from '#lib/components/AuthOverlay.svelte';
	import BottomBar from '#lib/components/BottomBar.svelte';
	import CookieNotice from '#lib/components/CookieNotice.svelte';
	import EarlyAccess from '#lib/components/EarlyAccess.svelte';
	import FeedbackDialog from '#lib/components/FeedbackDialog.svelte';
	import ListingShareTags from '#lib/components/ListingShareTags.svelte';
	import GuideOverlay from '#lib/components/GuideOverlay.svelte';
	import NotificationBanners from '#lib/components/NotificationBanners.svelte';
	import NotificationCenter from '#lib/components/NotificationCenter.svelte';
	import NotificationsOverlay from '#lib/components/NotificationsOverlay.svelte';
	import PledgeSheet from '#lib/components/PledgeSheet.svelte';
	import { pledgeBeforeHosting } from '#lib/ui/pledge.svelte.ts';
	import SiteBarHost from '#lib/components/SiteBarHost.svelte';
	import RouteGate from '#lib/components/RouteGate.svelte';
	import SaveToWishlist from '#lib/components/SaveToWishlist.svelte';
	import SettingsOverlay from '#lib/components/SettingsOverlay.svelte';
	import TimeSkip from '#lib/components/TimeSkip.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import VerifiedBadgeOverlay from '#lib/components/VerifiedBadgeOverlay.svelte';
	import Waitlist from '#lib/components/Waitlist.svelte';
	import { isOpenWhileLocked } from '#lib/gate/gate.ts';
	import { isOpenAbroad } from '#lib/region/region.ts';
	import { signInStartup } from '#lib/auth/signInStartup.ts';
	import { isSignedIn } from '#lib/api/api.ts';
	import { clearGuestDiscounts, loadGuestDiscounts } from '#lib/stays/guestDiscounts.svelte.ts';
	import { submitPendingAge } from '#lib/content/ageConfirmation.ts';
	import { pageTransition } from '#lib/ui/pageTransition.ts';
	import { markAppStarted } from '#lib/ui/appStarted.ts';
	import type { ShareableStay } from '#lib/stays/types.ts';

	let { children, data }: { children: Snippet; data: LayoutData } = $props();

	const sharedStay = $derived(
		page.route.id === '/stays/[id]' ? (page.data.stay as ShareableStay | null) : null
	);

	signInStartup.start();
	onNavigate(pageTransition);
	onMount(watchKeyboardViewport);
	onMount(markAppStarted);

	$effect.pre(() => {
		setApiBaseUrl(data.apiBaseUrl);
	});

	$effect(() => {
		void isSignedIn().then((signedIn) => {
			if (signedIn) void loadGuestDiscounts();
			else clearGuestDiscounts();
		});
	});

	$effect(() => {
		void isSignedIn().then(async (signedIn) => {
			if (signedIn) await submitPendingAge();
		});
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		rel="stylesheet"
		href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300..500;1,6..72,300..500&family=Geist:wght@300;400;500;600&display=swap"
	/>
</svelte:head>

{#if sharedStay}
	<ListingShareTags stay={sharedStay} apiBaseUrl={data.apiBaseUrl} />
{/if}

<svelte:window onclickcapture={pledgeBeforeHosting} />

<ClerkProvider publishableKey={data.clerkPublishableKey}>
	<SiteBarHost />
	{#if data.locked && !data.visitor.waitlisted}
		{#if isOpenWhileLocked(page.url.pathname)}
			{@render children()}
		{:else}
			<EarlyAccess />
		{/if}
		<GuideOverlay />
		<CookieNotice />
		<NotificationBanners />
		<Toast />
	{:else if !data.visitor.waitlisted}
		<RouteGate>
			{@render children()}
		</RouteGate>
		<BottomBar />
		<NotificationCenter />
		<NotificationBanners />
		<NotificationsOverlay />
		<CookieNotice />
		<PledgeSheet />
		<AuthOverlay />
		<AuthCelebration />
		<SaveToWishlist />
		<GuideOverlay />
		<VerifiedBadgeOverlay />
		<FeedbackDialog />
		<TimeSkip />
		<Toast />
	{:else}
		{#if isOpenAbroad(page.url.pathname)}
			{@render children()}
		{:else}
			<Waitlist />
		{/if}
		<GuideOverlay />
		<CookieNotice />
		<NotificationBanners />
		<Toast />
	{/if}
	<SettingsOverlay />
</ClerkProvider>

<style>
	:global(button, [role='button'], a.bg-button) {
		-webkit-user-select: none;
		user-select: none;
	}
	:global(input),
	:global(input::placeholder),
	:global(select) {
		text-overflow: ellipsis;
	}
	:global(*::-webkit-scrollbar) {
		width: 1px;
		height: 1px;
		background: transparent;
	}
	:global(*::-webkit-scrollbar:horizontal) {
		display: none;
		height: 0;
	}
	:global(html),
	:global(body) {
		overflow-x: clip;
		overscroll-behavior-y: none;
	}
	:global(html) {
		scrollbar-gutter: stable;
		touch-action: manipulation;
	}
	:global(*::-webkit-scrollbar-track),
	:global(*::-webkit-scrollbar-corner) {
		background: transparent;
	}
	:global(*::-webkit-scrollbar-thumb) {
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ink-3);
	}
	@supports not selector(::-webkit-scrollbar) {
		:global(*) {
			scrollbar-width: thin;
			scrollbar-color: var(--bg-ink-3) transparent;
		}
	}
</style>
