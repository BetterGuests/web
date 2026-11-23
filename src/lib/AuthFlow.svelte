<script>
	import { onMount, tick } from 'svelte';
	import { useClerkContext } from 'svelte-clerk';
	import {
		Avatar,
		Banner,
		Button,
		Divider,
		OtpInput,
		Row,
		Segmented,
		SocialButton,
		TextField
	} from '#lib/brand/index.js';
	import Modal from '#lib/Modal.svelte';
	import StepStage from '#lib/StepStage.svelte';
	import {
		CODE_LENGTH,
		CODE_LIFETIME_MINUTES,
		RESEND_COOLDOWN_SECONDS,
		cooldownSecondsLeft,
		describeError,
		isAlreadySignedIn,
		normalizeIdentifier,
		resendCode,
		returnPath,
		startOAuth,
		startVerification,
		submitCode
	} from '#lib/auth.js';
	import { authOverlay } from '#lib/authOverlay.svelte.js';
	import { clearRemembered, maskIdentifier, readRemembered } from '#lib/rememberedUser.js';

	const STEP_ORDER = ['welcome', 'choose', 'code'];
	const LOAD_TIMEOUT_MS = 10000;
	const TICK_MS = 250;

	const contactOptions = [
		{ value: 'phone', label: 'Phone' },
		{ value: 'email', label: 'Email' }
	];

	/** @type {{active?: boolean, step?: 'choose' | 'welcome' | 'code'}} */
	let { active = true, step = $bindable('choose') } = $props();

	const ctx = useClerkContext();
	const ready = $derived(ctx.isLoaded && !!ctx.clerk?.client);

	const initialRemembered = readRemembered();
	let remembered = $state(initialRemembered);
	let showWelcome = $state(initialRemembered !== null);

	/** @type {import('#lib/auth.js').ContactKind} */
	let kind = $state(initialRemembered?.kind ?? 'phone');
	let phone = $state('');
	let email = $state('');
	let fieldError = $state('');
	let problem = $state('');
	let notice = $state('');
	/** @type {import('#lib/auth.js').Verification | null} */
	let verification = $state(null);
	let code = $state('');
	let codeAttempt = $state(0);
	let wrongCode = $state(false);
	let busy = $state('');
	let readyAt = $state(0);
	let now = $state(Date.now());
	let loadTimedOut = $state(false);
	let moreOpen = $state(false);
	/** @type {HTMLInputElement | null} */
	let fieldRef = $state(null);

	const value = $derived(kind === 'phone' ? phone : email);
	const secondsLeft = $derived(cooldownSecondsLeft(readyAt, now));
	const sentTo = $derived(maskSent(verification));
	const sentKind = $derived(kindOf(verification));
	const working = $derived(busy !== '');
	const welcomeName = $derived(remembered?.firstName || 'back');

	$effect(() => {
		if (verification) step = 'code';
		else step = showWelcome && remembered ? 'welcome' : 'choose';
	});

	const ways = $derived([
		{
			key: 'email',
			label: 'Get a code by email',
			sub: sentKind === 'email' ? `Send a new code to ${sentTo}` : 'Enter your email'
		},
		{
			key: 'phone',
			label: 'Get a code by text message',
			sub: sentKind === 'phone' ? `Send a new code to ${sentTo}` : 'Enter your number'
		},
		{ key: 'google', label: 'Continue with Google', sub: '' },
		{ key: 'apple', label: 'Continue with Apple', sub: '' }
	]);

	/** @param {import('#lib/auth.js').Verification | null} current */
	function maskSent(current) {
		return current ? maskIdentifier(current.kind, current.identifier) : '';
	}

	/** @param {import('#lib/auth.js').Verification | null} current */
	function kindOf(current) {
		return current?.kind ?? null;
	}

	function liveClerk() {
		return /** @type {import('#lib/auth.js').Clerk} */ (ctx.clerk);
	}

	onMount(() => {
		const timer = setTimeout(() => (loadTimedOut = true), LOAD_TIMEOUT_MS);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		if (!active || step !== 'code') return;
		const timer = setInterval(() => (now = Date.now()), TICK_MS);
		return () => clearInterval(timer);
	});

	function startCooldown() {
		now = Date.now();
		readyAt = now + RESEND_COOLDOWN_SECONDS * 1000;
	}

	function chooseKind(/** @type {string} */ next) {
		kind = next === 'email' ? 'email' : 'phone';
		fieldError = '';
		problem = '';
	}

	function setValue(/** @type {string} */ next) {
		if (kind === 'phone') phone = next;
		else email = next;
		fieldError = '';
	}

	async function signInWith(/** @type {'google' | 'apple'} */ provider) {
		if (!ready || working) return;
		problem = '';
		busy = provider;
		try {
			await startOAuth(liveClerk(), provider, returnPath(authOverlay.next));
		} catch (error) {
			if (!isAlreadySignedIn(error)) problem = describeError(error);
			busy = '';
		}
	}

	async function submitIdentifier(/** @type {SubmitEvent} */ event) {
		event.preventDefault();
		if (!ready || working) return;
		problem = '';
		notice = '';
		const identifier = normalizeIdentifier(kind, value);
		if (!identifier) {
			fieldError =
				kind === 'phone'
					? 'Enter a phone number with area code, like (555) 123-4567.'
					: 'Enter an email like name@example.com.';
			fieldRef?.focus();
			return;
		}
		busy = 'identify';
		try {
			verification = await startVerification(liveClerk(), kind, identifier);
			code = '';
			codeAttempt += 1;
			startCooldown();
		} catch (error) {
			if (!isAlreadySignedIn(error)) problem = describeError(error);
		} finally {
			busy = '';
		}
	}

	async function verify(/** @type {string} */ entered) {
		if (!ready || working || !verification) return;
		problem = '';
		busy = 'verify';
		try {
			await submitCode(liveClerk(), verification, entered);
		} catch (error) {
			if (isAlreadySignedIn(error)) return;
			problem = describeError(error);
			code = '';
			wrongCode = true;
			codeAttempt += 1;
		} finally {
			busy = '';
		}
	}

	async function resend() {
		if (!ready || working || secondsLeft > 0 || !verification) return;
		problem = '';
		wrongCode = false;
		busy = 'resend';
		try {
			await resendCode(liveClerk(), verification);
			code = '';
			codeAttempt += 1;
			startCooldown();
		} catch (error) {
			problem = describeError(error);
		} finally {
			busy = '';
		}
	}

	async function focusField() {
		await tick();
		fieldRef?.focus();
	}

	async function goBack() {
		verification = null;
		code = '';
		problem = '';
		wrongCode = false;
		showWelcome = false;
		await focusField();
	}

	async function useAnotherKind(/** @type {import('#lib/auth.js').ContactKind} */ next) {
		verification = null;
		code = '';
		problem = '';
		wrongCode = false;
		showWelcome = false;
		chooseKind(next);
		await focusField();
	}

	/** @param {string} way */
	async function pickWay(way) {
		moreOpen = false;
		if (way === 'google' || way === 'apple') {
			await signInWith(way);
			return;
		}
		const picked = way === 'email' ? 'email' : 'phone';
		if (sentKind === picked) await resend();
		else await useAnotherKind(picked);
	}

	async function continueRemembered() {
		if (!remembered) return;
		showWelcome = false;
		chooseKind(remembered.kind);
		notice = `Enter the ${remembered.kind === 'email' ? 'email' : 'number'} ${remembered.masked} to get your code.`;
		await focusField();
	}

	function notYou() {
		clearRemembered();
		remembered = null;
		showWelcome = false;
		chooseKind('phone');
	}

	export function back() {
		if (step === 'code') goBack();
	}
</script>

<StepStage {step} order={STEP_ORDER}>
	{#snippet children(current)}
		<div class="content">
			{#if current === 'welcome' && remembered}
				<div class="welcome">
					<Avatar name={remembered.firstName} src={remembered.avatarUrl || undefined} size="lg" />
					<h3 class="serif">Welcome back, {welcomeName}</h3>
					<p class="lead"><strong>{remembered.masked}</strong></p>
				</div>
				<div class="stack">
					<Button fullWidth disabled={!ready} onclick={continueRemembered}>Log in</Button>
					<Button variant="ghost" size="md" onclick={notYou}>Not you?</Button>
				</div>
			{:else if current === 'choose'}
				<div class="stack">
					{#if problem}<Banner tone="error">{problem}</Banner>{/if}
					{#if notice}<Banner tone="info">{notice}</Banner>{/if}
					{#if loadTimedOut && !ready}
						<Banner tone="info" title="Still loading"
							>This is taking longer than usual. Refresh the page if it does not finish.</Banner
						>
					{/if}

					<SocialButton
						provider="google"
						loading={busy === 'google'}
						disabled={!ready || (working && busy !== 'google')}
						onclick={() => signInWith('google')}
					/>
					<SocialButton
						provider="apple"
						loading={busy === 'apple'}
						disabled={!ready || (working && busy !== 'apple')}
						onclick={() => signInWith('apple')}
					/>

					<Divider label="or" />

					<form class="stack" onsubmit={submitIdentifier} novalidate>
						<Segmented
							label="Continue with"
							options={contactOptions}
							value={kind}
							onchange={chooseKind}
						/>
						{#key kind}
							{#if kind === 'phone'}
								<TextField
									label="Phone number"
									type="tel"
									inputmode="tel"
									autocomplete="tel"
									name="phone"
									error={fieldError}
									disabled={working}
									bind:ref={fieldRef}
									value={phone}
									oninput={(/** @type {Event & {currentTarget: HTMLInputElement}} */ event) =>
										setValue(event.currentTarget.value)}
								/>
							{:else}
								<TextField
									label="Email"
									type="email"
									inputmode="email"
									autocomplete="email"
									autocapitalize="off"
									spellcheck="false"
									name="email"
									error={fieldError}
									disabled={working}
									bind:ref={fieldRef}
									value={email}
									oninput={(/** @type {Event & {currentTarget: HTMLInputElement}} */ event) =>
										setValue(event.currentTarget.value)}
								/>
							{/if}
						{/key}
						<div id="clerk-captcha"></div>
						<Button
							type="submit"
							fullWidth
							loading={busy === 'identify' || !ready}
							disabled={!value.trim() || (working && busy !== 'identify')}
						>
							Continue
						</Button>
					</form>
				</div>
			{:else}
				<p class="lead">
					We sent a code to <strong>{sentTo}</strong>. It expires in {CODE_LIFETIME_MINUTES} minutes.
				</p>

				<div class="stack">
					{#if problem}<Banner tone="error">{problem}</Banner>{/if}

					{#key codeAttempt}
						<OtpInput
							autofocus
							length={CODE_LENGTH}
							label="Verification code"
							invalid={wrongCode}
							disabled={working}
							bind:value={code}
							onchange={() => (wrongCode = false)}
							onComplete={verify}
						/>
					{/key}

					<div class="actions">
						<Button
							variant="ghost"
							size="md"
							loading={busy === 'resend'}
							disabled={secondsLeft > 0 || (working && busy !== 'resend')}
							onclick={resend}
						>
							{secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : 'Resend code'}
						</Button>
						<Button variant="ghost" size="md" disabled={working} onclick={() => (moreOpen = true)}>
							Try another way
						</Button>
					</div>
					{#if busy === 'verify'}
						<p class="lead status" role="status">Checking your code…</p>
					{/if}
				</div>
			{/if}
		</div>
	{/snippet}
</StepStage>

<Modal narrow title="Try another way" bind:open={moreOpen} onback={() => (moreOpen = false)}>
	<div class="ways">
		{#each ways as way, index (way.key)}
			<Row
				label={way.label}
				sub={way.sub || undefined}
				divider={index > 0}
				disabled={!ready && (way.key === 'google' || way.key === 'apple')}
				onclick={() => pickWay(way.key)}
			/>
		{/each}
	</div>
</Modal>

<style>
	.content {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.welcome {
		display: flex;
		flex-direction: column;
		gap: 8px;
		align-items: flex-start;
	}
	.serif {
		margin: 4px 0 0;
		font-family: var(--bg-serif);
		font-size: 32px;
		font-weight: 400;
		line-height: 1.05;
		letter-spacing: -0.03em;
	}
	.lead {
		margin: 0 0 8px;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.lead strong {
		color: var(--bg-ink);
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	.status {
		margin: 0;
		text-align: center;
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		align-items: center;
		justify-content: space-between;
	}
	.ways {
		display: flex;
		flex-direction: column;
	}
</style>
