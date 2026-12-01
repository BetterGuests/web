<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk';
	import { trackConversion, trackConversionOnce } from '#lib/analytics/conversions.ts';
	import { joinWaitlist } from '#lib/api/waitlist.ts';
	import { readAgeGate } from '#lib/auth/age.ts';
	import { launchEmailOf, launchMessage } from '#lib/auth/launchList.ts';
	import { needsName } from '#lib/auth/onboarding.ts';
	import type { DateParts } from '#lib/auth/types.ts';
	import AgeGate from '#lib/components/AgeGate.svelte';
	import AuthFlow from '#lib/components/AuthFlow.svelte';
	import EarlyLanding from '#lib/components/early/EarlyLanding.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import NameStep from '#lib/components/NameStep.svelte';
	import { rememberPendingDob, submitPendingAge, toIsoDate } from '#lib/content/ageConfirmation.ts';
	import { shareLink } from '#lib/gate/share.ts';

	let { wrongPassword = false }: { wrongPassword?: boolean } = $props();

	const DESCRIPTION = 'Guest ID verification built in. Create your account and we’ll invite you.';

	const ctx = useClerkContext();

	let stage = $state<'intro' | 'gate' | 'blocked' | 'signUp'>('intro');
	let nameSaved = $state(false);

	const signedIn = $derived(Boolean(ctx.auth.userId));
	const askName = $derived(signedIn && !nameSaved && needsName(ctx.user));
	const launchEmail = $derived(signedIn ? launchEmailOf(ctx.user) : null);
	let listedEmail = '';

	$effect(() => {
		if (!launchEmail || launchEmail === listedEmail) return;
		listedEmail = launchEmail;
		joinWaitlist(launchEmail, page.data.visitor?.country ?? '').catch(() => {
			listedEmail = '';
		});
	});

	$effect(() => {
		if (signedIn) trackConversionOnce('waitlist_joined');
	});

	function showSignUp() {
		stage = 'signUp';
		trackConversion('signup_form_shown');
	}

	function start() {
		trackConversion('signup_started');
		const saved = readAgeGate();
		if (saved === 'adult') showSignUp();
		else stage = saved === 'minor' ? 'blocked' : 'gate';
		window.scrollTo({ top: 0 });
	}

	$effect(() => {
		if (signedIn) void submitPendingAge();
	});

	async function signOut() {
		stage = 'intro';
		await ctx.clerk?.signOut({ redirectUrl: resolve('/early-access') });
	}
</script>

<svelte:head>
	<title>Early access · Better Guests</title>
	<meta name="description" content={DESCRIPTION} />
	{#if !page.data.stay}
		<meta property="og:title" content="Better guests get rewarded" />
		<meta property="og:description" content={DESCRIPTION} />
		<meta property="og:type" content="website" />
		<meta property="og:url" content={shareLink(page.url.origin)} />
		<meta property="og:image" content="{page.url.origin}/social-banner.jpg" />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta property="og:image:alt" content="Better Guests" />
		<meta name="twitter:card" content="summary_large_image" />
	{/if}
</svelte:head>

{#if !signedIn && (stage === 'gate' || stage === 'blocked')}
	<AgeGate
		blocked={stage === 'blocked'}
		onpass={(parts: DateParts) => {
			rememberPendingDob(toIsoDate(parts));
			showSignUp();
		}}
	/>
{:else if askName || (!signedIn && stage === 'signUp')}
	<main class="early">
		<Logo />

		<section class="card">
			{#if askName}
				<h1>What’s your name?</h1>
				<div class="panel">
					<NameStep user={ctx.user} onsaved={() => (nameSaved = true)} />
				</div>
			{:else}
				<h1>Log in or sign up</h1>
				<div class="panel">
					<AuthFlow />
				</div>
			{/if}
		</section>

		<nav class="legal" aria-label="Legal">
			<a href={resolve('/[slug]', { slug: 'privacy' })}>Privacy</a>
			<a href={resolve('/[slug]', { slug: 'terms' })}>Terms</a>
		</nav>
	</main>
{:else}
	<EarlyLanding
		{signedIn}
		{wrongPassword}
		listMessage={launchMessage(launchEmail)}
		onstart={start}
		onsignout={signOut}
	/>
{/if}

<style>
	:global(body:has(.early)) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.early {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		min-height: 100dvh;
		padding: 24px 16px calc(96px + env(safe-area-inset-bottom));
	}
	.card {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 16px;
		width: 100%;
		max-width: 420px;
		padding: 32px 0;
		text-align: center;
	}
	h1 {
		margin: 0 0 4px;
		font-size: clamp(32px, 6vw, 44px);
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.1;
		text-wrap: balance;
	}
	.panel {
		width: 100%;
		margin-top: 8px;
		text-align: left;
	}
	.legal {
		display: flex;
		gap: 24px;
		font-size: 14px;
	}
	.legal a {
		color: var(--bg-ink-2);
	}
</style>
