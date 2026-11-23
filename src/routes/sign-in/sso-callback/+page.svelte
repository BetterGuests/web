<script>
	import { AuthenticateWithRedirectCallback } from 'svelte-clerk';
	import { TopBar } from '#lib/brand/index.js';
	import { DEFAULT_DESTINATION, SIGN_IN_PATH } from '#lib/auth.js';
</script>

<svelte:head>
	<title>Signing you in · BetterGuests</title>
</svelte:head>

<div class="screen">
	<TopBar backHref={SIGN_IN_PATH} />
	<main class="content">
		<h1 class="serif">Signing you in.</h1>
		<p class="lead" role="status">One moment. We are finishing up with your account.</p>
		<div id="clerk-captcha"></div>
	</main>
</div>

<AuthenticateWithRedirectCallback
	signInUrl={SIGN_IN_PATH}
	signUpUrl={SIGN_IN_PATH}
	continueSignUpUrl={SIGN_IN_PATH}
	signInFallbackRedirectUrl={DEFAULT_DESTINATION}
	signUpFallbackRedirectUrl={DEFAULT_DESTINATION}
/>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.screen {
		display: flex;
		flex-direction: column;
		max-width: 480px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 8px 20px 24px;
		box-sizing: border-box;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.serif {
		margin: 4px 0 0;
		font-family: var(--bg-serif);
		font-size: 36px;
		font-weight: 400;
		line-height: 1;
		letter-spacing: -0.03em;
	}
	.lead {
		margin: 0 0 8px;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
</style>
