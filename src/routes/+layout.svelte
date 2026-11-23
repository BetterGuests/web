<script>
	import favicon from '#lib/assets/favicon.svg';
	import '#lib/brand/tokens.css';
	import '#lib/motion.css';
	import { ClerkProvider } from 'svelte-clerk';
	import { setApiBaseUrl } from '#lib/api.js';
	import AuthOverlay from '#lib/AuthOverlay.svelte';
	import BottomBar from '#lib/BottomBar.svelte';
	import CookieNotice from '#lib/CookieNotice.svelte';
	import Toast from '#lib/Toast.svelte';
	import { setPersonaEnvironmentId } from '#lib/onboarding.js';
	import { isSignedIn } from '#lib/api.js';
	import { submitPendingAge } from '#lib/compliance.js';

	/** @type {{children: import('svelte').Snippet, data: import('./$types').LayoutData}} */
	let { children, data } = $props();

	const applyApiBaseUrl = () => setApiBaseUrl(data.apiBaseUrl);
	applyApiBaseUrl();
	setPersonaEnvironmentId(data.personaEnvironmentId);

	$effect(() => {
		isSignedIn().then((signedIn) => {
			if (signedIn) submitPendingAge();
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
	<Toast />
</ClerkProvider>

<style>
	:global(button, [role='button'], a.bg-button) {
		-webkit-user-select: none;
		user-select: none;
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
