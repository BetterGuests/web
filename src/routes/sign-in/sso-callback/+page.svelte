<script lang="ts">
	import { useClerkContext } from 'svelte-clerk';
	import { Banner, Button, TopBar } from '#lib/brand/index.ts';
	import { describeError } from '#lib/auth/errors.ts';
	import { DEFAULT_DESTINATION, SIGN_IN_PATH } from '#lib/auth/paths.ts';

	const ctx = useClerkContext();

	let failure = $state('');
	let started = false;

	$effect(() => {
		const clerk = ctx.clerk;
		if (!clerk || started) return;
		started = true;
		clerk
			.handleRedirectCallback({
				signInUrl: SIGN_IN_PATH,
				signUpUrl: SIGN_IN_PATH,
				continueSignUpUrl: SIGN_IN_PATH,
				signInFallbackRedirectUrl: DEFAULT_DESTINATION,
				signUpFallbackRedirectUrl: DEFAULT_DESTINATION
			})
			.catch((error: unknown) => {
				console.error('Sign-in redirect failed', error);
				failure = describeError(error);
			});
	});
</script>

<svelte:head>
	<title>Signing you in · BetterGuests</title>
</svelte:head>

<div class="screen">
	<TopBar backHref={SIGN_IN_PATH} />
	<main class="content">
		<h1 class="serif">Signing you in.</h1>
		{#if failure}
			<Banner tone="error">{failure}</Banner>
			<Button fullWidth href={SIGN_IN_PATH}>Try again</Button>
		{:else}
			<p class="lead" role="status">One moment. We are finishing up with your account.</p>
		{/if}
		<div id="clerk-captcha"></div>
	</main>
</div>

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
