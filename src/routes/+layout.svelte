<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import favicon from '#lib/assets/favicon.svg';
	import '#lib/brand/tokens.css';
	import '#lib/ui/motion.css';
	import { ClerkProvider } from 'svelte-clerk';
	import { setApiBaseUrl } from '#lib/api/api.ts';
	import AuthCelebration from '#lib/components/AuthCelebration.svelte';
	import AuthOverlay from '#lib/components/AuthOverlay.svelte';
	import BottomBar from '#lib/components/BottomBar.svelte';
	import CheckoutOverlay from '#lib/components/CheckoutOverlay.svelte';
	import CookieNotice from '#lib/components/CookieNotice.svelte';
	import GuideOverlay from '#lib/components/GuideOverlay.svelte';
	import SaveToWishlist from '#lib/components/SaveToWishlist.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import VerifiedBadgeOverlay from '#lib/components/VerifiedBadgeOverlay.svelte';
	import { setPersonaEnvironmentId } from '#lib/auth/personaConfig.ts';
	import { isSignedIn } from '#lib/api/api.ts';
	import { submitPendingAge } from '#lib/content/ageConfirmation.ts';

	let { children, data }: { children: Snippet; data: LayoutData } = $props();

	$effect.pre(() => {
		setApiBaseUrl(data.apiBaseUrl);
		setPersonaEnvironmentId(data.personaEnvironmentId);
	});

	$effect(() => {
		void isSignedIn().then(async (signedIn) => {
			if (signedIn) await submitPendingAge();
		});
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		rel="stylesheet"
		href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300..500;1,6..72,300..500&family=Geist:wght@300;400;500;600&display=swap"
	/>
</svelte:head>

<ClerkProvider publishableKey={data.clerkPublishableKey}>
	{@render children()}
	<BottomBar />
	<CookieNotice />
	<AuthOverlay />
	<CheckoutOverlay />
	<AuthCelebration />
	<SaveToWishlist />
	<GuideOverlay />
	<VerifiedBadgeOverlay />
	<Toast />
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
