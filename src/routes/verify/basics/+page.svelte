<script lang="ts">
	import { onMount } from 'svelte';
	import { useClerkContext } from 'svelte-clerk';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import {
		Banner,
		BrandLoader,
		Button,
		Checkbox,
		OtpInput,
		TextField,
		TopBar
	} from '#lib/brand/index.ts';
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import IdArt from '#lib/components/identity/IdArt.svelte';
	import { CODE_LENGTH } from '#lib/auth/auth.ts';
	import { clerkMessage } from '#lib/auth/errors.ts';
	import { safeNextPath } from '#lib/auth/paths.ts';
	import {
		confirmPhoneCode,
		startAddPhone,
		toE164,
		verifiedPhone,
		type PhoneResource
	} from '#lib/auth/linkPhone.ts';
	import { AGREEMENT_SECTIONS, AGREEMENT_TITLE, AGREEMENT_VERSION } from '#lib/trust/agreement.ts';
	import {
		acceptAgreement,
		getTrustStatus,
		syncVerifiedPhone,
		type TrustStatus
	} from '#lib/trust/api.ts';

	const ctx = useClerkContext();
	const next = $derived(safeNextPath(page.url.searchParams.get('next')) ?? '/');

	type Busy = '' | 'send' | 'verify' | 'agree';
	let status = $state<TrustStatus | null>(null);
	let loadFailed = $state(false);
	let busy = $state<Busy>('');
	let problem = $state('');
	let typed = $state('');
	let code = $state('');
	let attempt = $state(0);
	let pending = $state<PhoneResource | null>(null);
	let agreed = $state(false);

	const done = $derived(status?.phoneVerified === true && status.agreementAccepted);
	const versionMatches = $derived(status?.currentAgreementVersion === AGREEMENT_VERSION);

	onMount(async () => {
		try {
			const loaded = await getTrustStatus();
			const user = ctx.user;
			status =
				!loaded.phoneVerified && user && verifiedPhone(user) ? await syncVerifiedPhone() : loaded;
		} catch {
			loadFailed = true;
		}
	});

	$effect(() => {
		if (done) window.location.assign(next);
	});

	async function sendCode(event: SubmitEvent) {
		event.preventDefault();
		problem = '';
		const number = toE164(typed);
		const user = ctx.user;
		if (!number) {
			problem = 'Enter a mobile number, like 618 555 0100.';
			return;
		}
		if (!user) {
			problem = 'Sign in again, then add your number.';
			return;
		}
		busy = 'send';
		try {
			pending = await startAddPhone(user, number);
			if (pending.verification.status === 'verified') {
				status = await syncVerifiedPhone();
				pending = null;
			}
		} catch (error) {
			problem = clerkMessage(
				error,
				'We could not text a code to that number. Check it and try again.'
			);
		} finally {
			busy = '';
		}
	}

	async function verify(entered: string) {
		if (!pending || busy) return;
		problem = '';
		busy = 'verify';
		try {
			await confirmPhoneCode(pending, entered);
			await ctx.user?.reload();
			status = await syncVerifiedPhone();
			pending = null;
		} catch (error) {
			problem = clerkMessage(error, 'That code didn’t work. Check it and try again.');
			code = '';
			attempt += 1;
		} finally {
			busy = '';
		}
	}

	async function agree() {
		problem = '';
		busy = 'agree';
		try {
			status = await acceptAgreement(AGREEMENT_VERSION);
		} catch {
			problem = 'We could not save that. Reload the page and try again.';
		} finally {
			busy = '';
		}
	}
</script>

<svelte:head>
	<title>Finish your account · BetterGuests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="basics">
	<TopBar title="Finish your account" backHref={next} />

	{#if loadFailed}
		<ErrorToast message="We couldn’t load your account. Reload the page to try again." />
		<Button
			variant="secondary"
			fullWidth
			onclick={() => {
				window.location.reload();
			}}>Reload</Button
		>
	{:else if !status || done}
		<BrandLoader />
	{:else}
		<p class="lead">Two quick steps before your first booking. Hosts see that you’ve done both.</p>
		<ErrorToast message={problem} />

		<section class="step" aria-labelledby="phone-heading">
			<div class="step-head">
				<div class="step-art"><IdArt name="phone" done={status.phoneVerified} /></div>
				<h2 id="phone-heading">1. Your mobile number</h2>
			</div>
			{#if status.phoneVerified}
				<p class="done">Verified.</p>
			{:else if !pending}
				<form class="stack" onsubmit={(event) => void sendCode(event)} novalidate>
					<TextField
						label="Mobile number"
						type="tel"
						inputmode="tel"
						autocomplete="tel"
						name="phone"
						disabled={busy !== ''}
						bind:value={typed}
					/>
					<p class="fine">
						We’ll text a one-time code to confirm it’s yours. Message and data rates may apply. We
						don’t send marketing texts, and we keep only a scrambled form of your number to spot
						repeat accounts.
					</p>
					<Button type="submit" fullWidth loading={busy === 'send'} disabled={!typed.trim()}>
						Text me a code
					</Button>
				</form>
			{:else}
				<div class="stack">
					<p class="lead">Enter the code we texted to <strong>{pending.phoneNumber}</strong>.</p>
					{#key attempt}
						<OtpInput
							autofocus
							length={CODE_LENGTH}
							label="Verification code"
							disabled={busy !== ''}
							bind:value={code}
							onComplete={(entered: string) => {
								void verify(entered);
							}}
						/>
					{/key}
					<Button
						variant="ghost"
						size="md"
						disabled={busy !== ''}
						onclick={() => {
							pending = null;
							code = '';
						}}>Use a different number</Button
					>
				</div>
			{/if}
		</section>

		<section class="step" aria-labelledby="agreement-heading">
			<div class="step-head">
				<div class="step-art"><IdArt name="agreement" done={status.agreementAccepted} /></div>
				<h2 id="agreement-heading">2. The guest agreement</h2>
			</div>
			{#if status.agreementAccepted}
				<p class="done">Accepted.</p>
			{:else if !versionMatches}
				<Banner tone="error"
					>This page is out of date. Reload it to see the current agreement.</Banner
				>
			{:else}
				<article class="agreement" aria-label={AGREEMENT_TITLE}>
					<h3>{AGREEMENT_TITLE}</h3>
					{#each AGREEMENT_SECTIONS as section (section.heading)}
						<h4>{section.heading}</h4>
						<p>{section.body}</p>
					{/each}
					<p class="fine">
						Version {AGREEMENT_VERSION}. This adds to our
						<a href={resolve('/[slug]', { slug: 'terms' })} target="_blank">terms</a> and
						<a href={resolve('/[slug]', { slug: 'privacy' })} target="_blank">privacy policy</a>.
					</p>
				</article>
				<Checkbox bind:checked={agreed} disabled={busy !== ''}>
					I have read and agree to the BetterGuests guest agreement.
				</Checkbox>
				<Button
					fullWidth
					loading={busy === 'agree'}
					disabled={!agreed || !status.phoneVerified}
					onclick={() => void agree()}
				>
					{status.phoneVerified ? 'Agree and continue' : 'Verify your number first'}
				</Button>
			{/if}
		</section>
	{/if}
</main>

<style>
	.basics {
		max-width: 560px;
		margin: 0 auto;
		padding: 16px 16px 48px;
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.lead {
		margin: 0;
		color: var(--bg-ink-2);
	}
	.step {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.step h2 {
		margin: 0;
		font-size: 18px;
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.done {
		margin: 0;
		color: var(--bg-verified-ink);
		font-weight: 600;
	}
	.fine {
		margin: 0;
		font-size: 13px;
		color: var(--bg-ink-2);
	}
	.agreement {
		max-height: 320px;
		overflow-y: auto;
		padding: 16px;
		border: 1px solid var(--bg-hairline);
		border-radius: 12px;
	}
	.agreement h3 {
		margin: 0 0 8px;
		font-size: 16px;
	}
	.agreement h4 {
		margin: 12px 0 4px;
		font-size: 14px;
	}
	.agreement p {
		margin: 0;
		font-size: 14px;
		line-height: 1.5;
	}
	.step-head {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.step-art {
		width: 88px;
		flex: 0 0 auto;
	}
</style>
