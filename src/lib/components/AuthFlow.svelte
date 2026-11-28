<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { useClerkContext } from 'svelte-clerk';
	import {
		Avatar,
		Button,
		Divider,
		OtpInput,
		Segmented,
		SocialButton,
		TextField
	} from '#lib/brand/index.ts';
	import PhoneField from '#lib/components/PhoneField.svelte';
	import StepStage from '#lib/components/StepStage.svelte';
	import {
		CODE_LENGTH,
		CODE_LIFETIME_MINUTES,
		RESEND_COOLDOWN_SECONDS,
		cooldownSecondsLeft,
		resendCode,
		startOAuth,
		startVerification,
		submitCode
	} from '#lib/auth/auth.ts';
	import { authOverlay } from '#lib/auth/authOverlay.svelte.ts';
	import { rememberIdResume } from '#lib/auth/resumeIdCheck.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';
	import { normalizeIdentifier } from '#lib/auth/contact.ts';
	import { describeError, isAlreadySignedIn } from '#lib/auth/errors.ts';
	import { returnPath } from '#lib/auth/paths.ts';
	import type { ContactKind, Provider, Verification } from '#lib/auth/types.ts';
	import { DEFAULT_COUNTRY } from '#lib/auth/countries.ts';
	import { clearRemembered, maskIdentifier, readRemembered } from '#lib/auth/rememberedUser.ts';

	type Step = 'choose' | 'welcome' | 'code';
	type Busy = '' | Provider | 'identify' | 'verify' | 'resend';

	interface Props {
		active?: boolean;
		step?: Step;
	}

	const STEP_ORDER: Step[] = ['welcome', 'choose', 'code'];
	const LOAD_TIMEOUT_MS = 10000;
	const SLOW_LOAD_MESSAGE =
		'This is taking longer than usual. Refresh the page if it does not finish.';
	const TICK_MS = 250;

	const contactOptions: { value: ContactKind; label: string }[] = [
		{ value: 'phone', label: 'Phone' },
		{ value: 'email', label: 'Email' }
	];

	let { active = true, step = $bindable('choose') }: Props = $props();

	const ctx = useClerkContext();
	const ready = $derived(ctx.isLoaded && !!ctx.clerk?.client);

	const initialRemembered = readRemembered();
	let remembered = $state(initialRemembered);
	let showWelcome = $state(initialRemembered !== null);

	let kind = $state<ContactKind>(initialRemembered?.kind ?? 'phone');
	let phone = $state('');
	let country = $state<string>(DEFAULT_COUNTRY);
	let email = $state('');
	let fieldError = $state('');
	let verification = $state<Verification | null>(null);
	let code = $state('');
	let codeAttempt = $state(0);
	let wrongCode = $state(false);
	let busy = $state<Busy>('');
	let readyAt = $state(0);
	let now = $state(Date.now());
	let fieldRef = $state<HTMLInputElement | null>(null);

	const value = $derived(kind === 'phone' ? phone : email);
	const identifier = $derived(normalizeIdentifier(kind, value, country));
	const secondsLeft = $derived(cooldownSecondsLeft(readyAt, now));
	const sentTo = $derived(maskSent(verification));
	const working = $derived(busy !== '');
	const welcomeName = $derived(
		remembered && remembered.firstName !== '' ? remembered.firstName : 'back'
	);

	$effect(() => {
		if (verification) step = 'code';
		else step = showWelcome && remembered ? 'welcome' : 'choose';
	});

	function maskSent(current: Verification | null) {
		return current ? maskIdentifier(current.kind, current.identifier) : '';
	}

	onMount(() => {
		const timer = setTimeout(() => {
			if (!ready) showToast(SLOW_LOAD_MESSAGE, { tone: 'info' });
		}, LOAD_TIMEOUT_MS);
		return () => {
			clearTimeout(timer);
		};
	});

	$effect(() => {
		if (!active || step !== 'code') return;
		const timer = setInterval(() => {
			now = Date.now();
		}, TICK_MS);
		return () => {
			clearInterval(timer);
		};
	});

	function startCooldown() {
		now = Date.now();
		readyAt = now + RESEND_COOLDOWN_SECONDS * 1000;
	}

	function chooseKind(next: string) {
		kind = next === 'email' ? 'email' : 'phone';
		fieldError = '';
	}

	function invalidMessage() {
		return kind === 'phone'
			? 'Enter your phone number with area code, like (555) 123-4567.'
			: 'Enter an email like name@example.com.';
	}

	function validateOnBlur() {
		if (value.trim() !== '' && !identifier) fieldError = invalidMessage();
	}

	function setValue(next: string) {
		if (kind === 'phone') phone = next;
		else email = next;
		fieldError = '';
	}

	async function signInWith(provider: Provider) {
		const clerk = ctx.clerk;
		if (!clerk || !ready || working) return;
		busy = provider;
		rememberIdResume(authOverlay.requireId);
		try {
			await startOAuth(clerk, provider, returnPath(authOverlay.next));
		} catch (error) {
			if (!isAlreadySignedIn(error)) showToast(describeError(error));
			busy = '';
		}
	}

	async function submitIdentifier(event: SubmitEvent) {
		event.preventDefault();
		const clerk = ctx.clerk;
		if (!clerk || !ready || working) return;
		if (!identifier) {
			fieldError = invalidMessage();
			fieldRef?.focus();
			return;
		}
		busy = 'identify';
		try {
			verification = await startVerification(clerk, kind, identifier);
			code = '';
			codeAttempt += 1;
			startCooldown();
		} catch (error) {
			if (!isAlreadySignedIn(error)) showToast(describeError(error));
		} finally {
			busy = '';
		}
	}

	async function verify(entered: string) {
		const clerk = ctx.clerk;
		if (!clerk || !ready || working || !verification) return;
		busy = 'verify';
		try {
			await submitCode(clerk, verification, entered);
		} catch (error) {
			if (isAlreadySignedIn(error)) return;
			showToast(describeError(error));
			code = '';
			wrongCode = true;
			codeAttempt += 1;
		} finally {
			busy = '';
		}
	}

	async function resend() {
		const clerk = ctx.clerk;
		if (!clerk || !ready || working || secondsLeft > 0 || !verification) return;
		wrongCode = false;
		busy = 'resend';
		try {
			await resendCode(clerk, verification);
			code = '';
			codeAttempt += 1;
			startCooldown();
		} catch (error) {
			showToast(describeError(error));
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
		wrongCode = false;
		showWelcome = false;
		await focusField();
	}

	async function askForRememberedIdentifier() {
		if (!remembered) return;
		showWelcome = false;
		chooseKind(remembered.kind);
		showToast(
			`Enter the ${remembered.kind === 'email' ? 'email' : 'number'} ${remembered.masked} to get your code.`,
			{ tone: 'info' }
		);
		await focusField();
	}

	async function continueRemembered() {
		const clerk = ctx.clerk;
		if (!clerk || !remembered || working) return;
		const { kind: rememberedKind, identifier } = remembered;
		if (!identifier) {
			await askForRememberedIdentifier();
			return;
		}
		busy = 'identify';
		try {
			verification = await startVerification(clerk, rememberedKind, identifier);
			code = '';
			codeAttempt += 1;
			startCooldown();
		} catch (error) {
			if (!isAlreadySignedIn(error)) {
				showWelcome = false;
				chooseKind(rememberedKind);
				showToast(describeError(error));
			}
		} finally {
			busy = '';
		}
	}

	function notYou() {
		clearRemembered();
		remembered = null;
		showWelcome = false;
		chooseKind('phone');
	}

	export function back() {
		if (step === 'code') void goBack();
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
					<Button
						fullWidth
						disabled={!ready}
						loading={busy === 'identify'}
						onclick={() => {
							void continueRemembered();
						}}>Log in</Button
					>
					<Button variant="ghost" size="md" onclick={notYou}>Not you?</Button>
				</div>
			{:else if current === 'choose'}
				<div class="stack">
					<form
						class="stack"
						onsubmit={(event) => {
							void submitIdentifier(event);
						}}
						novalidate
					>
						<Segmented
							label="Continue with"
							options={contactOptions}
							value={kind}
							onchange={chooseKind}
						/>
						{#key kind}
							{#if kind === 'phone'}
								<PhoneField
									bind:country
									error={fieldError}
									disabled={working}
									bind:ref={fieldRef}
									value={phone}
									onblur={validateOnBlur}
									oninput={(event: Event & { currentTarget: HTMLInputElement }) => {
										setValue(event.currentTarget.value);
									}}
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
									onblur={validateOnBlur}
									oninput={(event: Event & { currentTarget: HTMLInputElement }) => {
										setValue(event.currentTarget.value);
									}}
								/>
							{/if}
						{/key}
						<div id="clerk-captcha"></div>
						<Button
							type="submit"
							fullWidth
							loading={busy === 'identify' || !ready}
							disabled={!identifier || (working && busy !== 'identify')}
						>
							Continue
						</Button>
					</form>

					<Divider label="or" />

					<SocialButton
						provider="google"
						loading={busy === 'google'}
						disabled={!ready || (working && busy !== 'google')}
						onclick={() => {
							void signInWith('google');
						}}
					/>
					<SocialButton
						provider="apple"
						loading={busy === 'apple'}
						disabled={!ready || (working && busy !== 'apple')}
						onclick={() => {
							void signInWith('apple');
						}}
					/>
					<SocialButton
						provider="facebook"
						loading={busy === 'facebook'}
						disabled={!ready || (working && busy !== 'facebook')}
						onclick={() => {
							void signInWith('facebook');
						}}
					/>
				</div>
			{:else}
				<p class="lead">
					We sent a code to <strong>{sentTo}</strong>. It expires in {CODE_LIFETIME_MINUTES} minutes.
				</p>

				<div class="stack">
					{#key codeAttempt}
						<OtpInput
							autofocus
							length={CODE_LENGTH}
							label="Verification code"
							invalid={wrongCode}
							disabled={working}
							bind:value={code}
							onchange={() => (wrongCode = false)}
							onComplete={(entered: string) => {
								void verify(entered);
							}}
						/>
					{/key}

					<div class="actions">
						<Button
							variant="ghost"
							size="md"
							disabled={working}
							onclick={() => {
								void goBack();
							}}
						>
							Back
						</Button>
						<Button
							variant="ghost"
							size="md"
							loading={busy === 'resend'}
							disabled={secondsLeft > 0 || (working && busy !== 'resend')}
							onclick={() => {
								void resend();
							}}
						>
							{secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : 'Resend code'}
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
		font-family: var(--bg-sans);
		font-size: 32px;
		font-weight: 500;
		line-height: 1.05;
		letter-spacing: -0.06em;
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
</style>
