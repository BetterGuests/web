<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { useClerkContext } from 'svelte-clerk';
	import AgeGate from '#lib/components/AgeGate.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import OnboardingStepper from '#lib/components/OnboardingStepper.svelte';
	import { Button, OtpInput, TextField } from '#lib/brand/index.ts';
	import { readAgeGate } from '#lib/auth/age.ts';
	import {
		CODE_LENGTH,
		CODE_LIFETIME_MINUTES,
		RESEND_COOLDOWN_SECONDS,
		cooldownSecondsLeft
	} from '#lib/auth/auth.ts';
	import { describeError, isAlreadySignedIn } from '#lib/auth/errors.ts';
	import { maskEmail } from '#lib/auth/rememberedUser.ts';
	import type { DateParts } from '#lib/auth/types.ts';
	import { rememberPendingDob, toIsoDate } from '#lib/content/ageConfirmation.ts';
	import {
		BUSINESS_COUNTRIES,
		PHONE_COUNTRIES,
		PMS_CHOICES,
		PROPERTY_COUNTS,
		dialCodeFor,
		emptyHostJoinForm,
		firstFieldWithError,
		signUpParams,
		validateHostJoin,
		type HostJoinErrors,
		type HostJoinField,
		type PhoneCountry
	} from '#lib/onboarding/hostJoin.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	type Stage = 'checking' | 'gate' | 'blocked' | 'form' | 'code';

	const NEXT_PATH = '/onboarding/step-2-import';
	const TICK_MS = 250;
	const EMAIL_STRATEGY = 'email_code';

	const ctx = useClerkContext();
	const ready = $derived(ctx.isLoaded && !!ctx.clerk?.client);

	let stage = $state<Stage>('checking');
	let form = $state(emptyHostJoinForm());
	let errors = $state<HostJoinErrors>({});
	let code = $state('');
	let codeAttempt = $state(0);
	let wrongCode = $state(false);
	let busy = $state<'' | 'create' | 'verify' | 'resend'>('');
	let readyAt = $state(0);
	let now = $state(Date.now());
	let formElement = $state<HTMLFormElement>();

	const working = $derived(busy !== '');
	const secondsLeft = $derived(cooldownSecondsLeft(readyAt, now));
	const dial = $derived(dialCodeFor(form.phoneCountry));

	onMount(() => {
		const saved = readAgeGate();
		stage = saved === 'adult' ? 'form' : saved === 'minor' ? 'blocked' : 'gate';
	});

	$effect(() => {
		if (ctx.user && stage === 'form') void goto(resolve(NEXT_PATH as '/'), { replace: true });
	});

	$effect(() => {
		if (stage !== 'code') return;
		const timer = setInterval(() => {
			now = Date.now();
		}, TICK_MS);
		return () => {
			clearInterval(timer);
		};
	});

	function clearError(field: HostJoinField) {
		if (errors[field] === undefined) return;
		errors = { ...errors, [field]: undefined };
	}

	function startCooldown() {
		now = Date.now();
		readyAt = now + RESEND_COOLDOWN_SECONDS * 1000;
	}

	async function focusField(field: HostJoinField) {
		await tick();
		formElement?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
	}

	async function createAccount(event: SubmitEvent) {
		event.preventDefault();
		const clerk = ctx.clerk;
		if (!clerk?.client || !ready || working) return;
		errors = validateHostJoin(form);
		const first = firstFieldWithError(errors);
		if (first) {
			showToast(errors[first] ?? 'Check the highlighted fields.');
			await focusField(first);
			return;
		}
		busy = 'create';
		try {
			const signUp = await clerk.client.signUp.create(signUpParams(form));
			await signUp.prepareEmailAddressVerification({ strategy: EMAIL_STRATEGY });
			code = '';
			codeAttempt += 1;
			startCooldown();
			stage = 'code';
		} catch (error) {
			if (!isAlreadySignedIn(error)) showToast(describeError(error));
		} finally {
			busy = '';
		}
	}

	async function verify(entered: string) {
		const clerk = ctx.clerk;
		if (!clerk?.client || working) return;
		busy = 'verify';
		try {
			const attempt = await clerk.client.signUp.attemptEmailAddressVerification({
				code: entered
			});
			if (attempt.status !== 'complete') throw new Error('sign_up_incomplete');
			await clerk.setActive({
				session: attempt.createdSessionId,
				navigate: () => goto(resolve(NEXT_PATH as '/'))
			});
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
		if (!clerk?.client || working || secondsLeft > 0) return;
		wrongCode = false;
		busy = 'resend';
		try {
			await clerk.client.signUp.prepareEmailAddressVerification({ strategy: EMAIL_STRATEGY });
			code = '';
			codeAttempt += 1;
			startCooldown();
		} catch (error) {
			showToast(describeError(error));
		} finally {
			busy = '';
		}
	}

	function backToForm() {
		code = '';
		wrongCode = false;
		stage = 'form';
	}

	function onPhoneCountry(next: PhoneCountry) {
		form.phoneCountry = next;
	}
</script>

<svelte:head>
	<title>Become a host · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if stage === 'gate' || stage === 'blocked'}
	<AgeGate
		blocked={stage === 'blocked'}
		onpass={(parts: DateParts) => {
			rememberPendingDob(toIsoDate(parts));
			stage = 'form';
		}}
	/>
{:else if stage === 'form' || stage === 'code'}
	<div class="page">
		<header class="top"><Logo /></header>
		<div class="steps"><OnboardingStepper current="join" /></div>

		<main class="main">
			<h1>Become a Better Guests host</h1>
			<p class="intro">Create your account and start listing properties.</p>
			<p class="login">
				Already have an account?
				<a href={resolve('/sign-in/[...rest]', { rest: '' })}>Log in</a>
			</p>

			{#if stage === 'form'}
				<form
					class="card"
					bind:this={formElement}
					onsubmit={(event) => {
						void createAccount(event);
					}}
					novalidate
				>
					<section class="group">
						<h2>Your login and contact information</h2>
						<p class="hint">
							Enter the primary contact for your account. We only use this for account updates and
							support, and it is never shared with travelers.
						</p>
						<div class="pair">
							<TextField
								label="First name"
								name="firstName"
								autocomplete="given-name"
								error={errors.firstName}
								bind:value={form.firstName}
								oninput={() => {
									clearError('firstName');
								}}
							/>
							<TextField
								label="Last name"
								name="lastName"
								autocomplete="family-name"
								error={errors.lastName}
								bind:value={form.lastName}
								oninput={() => {
									clearError('lastName');
								}}
							/>
						</div>
						<TextField
							label="Email"
							name="email"
							type="email"
							inputmode="email"
							autocomplete="email"
							autocapitalize="off"
							spellcheck="false"
							error={errors.email}
							bind:value={form.email}
							oninput={() => {
								clearError('email');
							}}
						/>
						<div class="phone">
							<Dropdown
								label="Phone country"
								options={PHONE_COUNTRIES}
								value={form.phoneCountry}
								onchange={onPhoneCountry}
							/>
							<TextField
								label={dial ? `Phone number (${dial})` : 'Phone number'}
								name="phone"
								type="tel"
								inputmode="tel"
								autocomplete="tel-national"
								error={errors.phone}
								bind:value={form.phone}
								oninput={() => {
									clearError('phone');
								}}
							/>
						</div>
					</section>

					<section class="group">
						<h2>Business details</h2>
						<TextField
							label="Company name"
							name="companyName"
							autocomplete="organization"
							error={errors.companyName}
							bind:value={form.companyName}
							oninput={() => {
								clearError('companyName');
							}}
						/>
						<div class="select" data-error={errors.propertyCount ? '' : undefined}>
							<Dropdown
								label="Number of properties"
								placeholder="Number of properties"
								options={PROPERTY_COUNTS}
								bind:value={form.propertyCount}
								onchange={() => {
									clearError('propertyCount');
								}}
							/>
							{#if errors.propertyCount}<p class="error" role="alert">
									{errors.propertyCount}
								</p>{/if}
						</div>
						<div class="select" data-error={errors.pms ? '' : undefined}>
							<Dropdown
								label="Property system"
								placeholder="PMS software"
								options={PMS_CHOICES}
								bind:value={form.pms}
								onchange={() => {
									clearError('pms');
								}}
							/>
							{#if errors.pms}<p class="error" role="alert">{errors.pms}</p>{/if}
						</div>
						<TextField
							label="Company website (optional)"
							name="website"
							type="url"
							inputmode="url"
							autocomplete="url"
							autocapitalize="off"
							spellcheck="false"
							error={errors.website}
							bind:value={form.website}
							oninput={() => {
								clearError('website');
							}}
						/>
					</section>

					<section class="group">
						<h2>Business address</h2>
						<TextField
							label="Street address"
							name="line1"
							autocomplete="address-line1"
							error={errors.line1}
							bind:value={form.line1}
							oninput={() => {
								clearError('line1');
							}}
						/>
						<TextField
							label="Apt, suite, etc. (optional)"
							name="line2"
							autocomplete="address-line2"
							bind:value={form.line2}
						/>
						<div class="pair">
							<TextField
								label="City"
								name="city"
								autocomplete="address-level2"
								error={errors.city}
								bind:value={form.city}
								oninput={() => {
									clearError('city');
								}}
							/>
							<TextField
								label="State"
								name="region"
								autocomplete="address-level1"
								error={errors.region}
								bind:value={form.region}
								oninput={() => {
									clearError('region');
								}}
							/>
						</div>
						<div class="pair">
							<TextField
								label="Zip or postal code"
								name="postalCode"
								autocomplete="postal-code"
								error={errors.postalCode}
								bind:value={form.postalCode}
								oninput={() => {
									clearError('postalCode');
								}}
							/>
							<Dropdown label="Country" options={BUSINESS_COUNTRIES} bind:value={form.country} />
						</div>
					</section>

					<p class="legal">
						By continuing, you agree to the
						<a href={resolve('/[slug]', { slug: 'terms' })}>Terms and Conditions</a>
						and acknowledge the
						<a href={resolve('/[slug]', { slug: 'privacy' })}>Privacy Policy</a>.
					</p>
					<Button type="submit" fullWidth loading={busy === 'create' || !ready}>
						Create account and continue
					</Button>
				</form>
			{:else}
				<div class="card code">
					<h2>Confirm your email</h2>
					<p class="hint">
						Code sent to <strong>{maskEmail(form.email.trim().toLowerCase())}</strong>. It expires
						in
						{CODE_LIFETIME_MINUTES} minutes.
					</p>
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
						<Button variant="ghost" size="md" disabled={working} onclick={backToForm}>Back</Button>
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
				</div>
			{/if}
		</main>
	</div>
{/if}

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.page {
		min-height: 100dvh;
		padding: 0 var(--bg-page-x) 128px;
	}
	.top {
		display: flex;
		align-items: center;
		height: 72px;
	}
	.steps {
		max-width: 720px;
		margin: 8px auto 0;
	}
	.main {
		display: flex;
		flex-direction: column;
		align-items: center;
		max-width: 560px;
		margin: 32px auto 0;
	}
	h1 {
		margin: 0;
		align-self: flex-start;
		font-size: clamp(32px, 6vw, 48px);
		font-weight: 600;
		line-height: 1.05;
		letter-spacing: -0.04em;
	}
	.intro {
		align-self: flex-start;
		margin: 12px 0 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.45;
	}
	.login {
		margin: 20px 0 16px;
		font-size: 14px;
	}
	.login a,
	.legal a {
		color: var(--bg-ink);
		text-underline-offset: 3px;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 28px;
		width: 100%;
		padding: 24px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-sizing: border-box;
	}
	.card :global(.trigger) {
		min-height: 48px;
		box-sizing: border-box;
	}
	.group {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	h2 {
		margin: 0;
		font-size: 16px;
		font-weight: 600;
	}
	.hint {
		margin: -6px 0 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
	}
	.hint strong {
		color: var(--bg-ink);
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.phone {
		display: grid;
		grid-template-columns: minmax(140px, 1fr) 2fr;
		gap: 12px;
		align-items: start;
	}
	.select {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 13px;
	}
	.legal {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.5;
	}
	.code {
		gap: 16px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		align-items: center;
		justify-content: space-between;
	}
	@media (max-width: 520px) {
		.pair,
		.phone {
			grid-template-columns: 1fr;
		}
	}
</style>
