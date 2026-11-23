<script lang="ts">
	import type { PageProps } from './$types';
	import { page } from '$app/state';
	import { onDestroy, onMount } from 'svelte';
	import { Button, TopBar } from '#lib/brand/index.ts';
	import { ApiError } from '#lib/api/api.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { BIOMETRIC_CONSENT_TEXT, grantBiometricConsent } from '#lib/content/biometricConsent.ts';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { safeNextPath } from '#lib/auth/paths.ts';
	import { getVerificationStatus, openIdentityFlow, startInquiry } from '#lib/auth/persona.ts';
	import type { PersonaClient, VerificationStatus } from '#lib/auth/types.ts';

	const CHECK_DELAYS_MS = [2000, 4000, 8000, 16000];
	const HTTP_CONFLICT = 409;

	let { data }: PageProps = $props();

	type Phase =
		| 'loading'
		| 'loaderror'
		| 'idle'
		| 'starting'
		| 'inprogress'
		| 'checking'
		| 'slow'
		| 'verified'
		| 'review'
		| 'failed';

	let phase = $state<Phase>('loading');
	let message = $state('');
	let cancelled = $state(false);
	let consented = $state(false);
	let stopped = false;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let client: PersonaClient | undefined;

	const next = $derived(safeNextPath(page.url.searchParams.get('next')));
	const environmentId = $derived(data.personaEnvironmentId);
	const busy = $derived(phase === 'starting' || phase === 'checking');

	const FAILURE_COPY: Partial<Record<VerificationStatus, string>> = {
		failed: 'We could not check your ID this time.',
		declined: 'We could not accept that ID.',
		expired: 'The check ran out of time.'
	};

	onDestroy(() => {
		stopped = true;
		clearTimeout(timer);
		client?.destroy();
	});

	async function start() {
		if (!consented) return;
		message = '';
		cancelled = false;
		phase = 'starting';
		try {
			await grantBiometricConsent();
			const inquiry = await startInquiry({ replace: true });
			if (!environmentId) throw new Error('Verification is not set up yet.');
			client = await openIdentityFlow({
				environmentId,
				inquiry,
				onComplete: finishFlow,
				onCancel: () => {
					cancelled = true;
					phase = 'idle';
				},
				onError: (text) => {
					message = text;
					phase = 'failed';
				}
			});
			phase = 'inprogress';
		} catch (error) {
			const confirmPath = ageConfirmationPath(error, `${page.url.pathname}${page.url.search}`);
			if (confirmPath) {
				await goto(resolve(confirmPath));
				return;
			}
			if (error instanceof ApiError && error.status === HTTP_CONFLICT) {
				phase = 'verified';
				return;
			}
			message = error instanceof Error ? error.message : 'Something went wrong. Try again.';
			phase = 'failed';
		}
	}

	function applyStatus(status: VerificationStatus) {
		const failureCopy = FAILURE_COPY[status];
		if (status === 'completed') phase = 'verified';
		else if (status === 'needs_review') phase = 'review';
		else if (failureCopy) {
			message = failureCopy;
			phase = 'failed';
		} else return false;
		return true;
	}

	async function loadStatus() {
		phase = 'loading';
		message = '';
		try {
			const { status } = await getVerificationStatus();
			if (!applyStatus(status)) phase = 'idle';
		} catch (error) {
			message = error instanceof Error ? error.message : 'Something went wrong. Try again.';
			phase = 'loaderror';
		}
	}

	onMount(() => {
		if (environmentId) void loadStatus();
	});

	function finishFlow(flowStatus: string) {
		if (flowStatus === 'needs_review') phase = 'review';
		else checkLater(0);
	}

	async function runCheck(attempt: number) {
		if (stopped) return;
		try {
			const { status } = await getVerificationStatus();
			if (applyStatus(status)) return;
		} catch (error) {
			message = error instanceof Error ? error.message : '';
		}
		if (attempt + 1 < CHECK_DELAYS_MS.length) checkLater(attempt + 1);
		else phase = 'slow';
	}

	function checkLater(attempt: number) {
		phase = 'checking';
		timer = setTimeout(() => {
			void runCheck(attempt);
		}, CHECK_DELAYS_MS[attempt]);
	}

	function checkAgain() {
		message = '';
		checkLater(0);
	}
</script>

<svelte:head>
	<title>Verify your ID · BetterGuests</title>
</svelte:head>

<div class="screen">
	<TopBar backHref={next ?? '/'} />

	<main class="content">
		{#if !environmentId}
			<h1 class="serif">Verification is <em>not set up yet.</em></h1>
			<p class="lede">Please try again later. We are still getting this ready.</p>
		{:else if phase === 'loading'}
			<h1 class="serif">One <em>moment.</em></h1>
			<p class="lede" role="status">Looking up your ID check.</p>
		{:else if phase === 'loaderror'}
			<h1 class="serif">We could not <em>load this.</em></h1>
			<p class="lede" role="alert">{message}</p>
		{:else if phase === 'verified'}
			<svg
				class="seal"
				width="56"
				height="56"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
				><path
					d="M12 2.5l2.4 1.7 2.9-.2.9 2.8 2.4 1.7-.9 2.8.9 2.8-2.4 1.7-.9 2.8-2.9-.2L12 21.5l-2.4-1.7-2.9.2-.9-2.8-2.4-1.7.9-2.8-.9-2.8 2.4-1.7.9-2.8 2.9.2z"
				/><path d="M8.6 12.2l2.3 2.3 4.6-4.7" /></svg
			>
			<h1 class="serif" tabindex="-1">You are <em>verified.</em></h1>
			<p class="lede">You can now earn cash back on your stays.</p>
		{:else if phase === 'checking'}
			<h1 class="serif">We are <em>checking your ID.</em></h1>
			<p class="lede" role="status">This usually takes a few minutes. You can stay here.</p>
		{:else if phase === 'slow'}
			<h1 class="serif">Still <em>checking.</em></h1>
			<p class="lede" role="status">
				This is taking longer than usual. You can come back later. We will keep checking.
			</p>
		{:else if phase === 'review'}
			<h1 class="serif">We need a <em>closer look.</em></h1>
			<p class="lede">
				Our team will look at your ID. This can take a day or so. You do not need to do anything.
			</p>
		{:else if phase === 'failed'}
			<h1 class="serif">That did not <em>work.</em></h1>
			<p class="lede" role="alert">{message || 'We could not check your ID this time.'}</p>
			<p class="lede">Use a clear photo in good light. Then try again.</p>
		{:else}
			<h1 class="serif">Verify to <em>earn it back.</em></h1>
			<p class="lede">
				We check that you are you. This keeps hosts and guests safe. It takes about 3 minutes.
			</p>
			{#if cancelled}
				<p class="lede">You closed the window. You can start again any time.</p>
			{/if}
		{/if}

		{#if environmentId && (phase === 'idle' || phase === 'starting' || phase === 'inprogress')}
			<ol class="card steps" aria-label="What you will do">
				<li><span class="n">1</span><span>Confirm your phone, if asked</span></li>
				<li><span class="n">2</span><span>Take a photo of your ID</span></li>
				<li><span class="n">3</span><span>Take a selfie</span></li>
			</ol>
			{#if phase === 'inprogress'}
				<p class="meta" role="status">Finish the steps in the window that opened.</p>
			{:else}
				<label class="consent">
					<input type="checkbox" bind:checked={consented} />
					<span
						>{BIOMETRIC_CONSENT_TEXT}
						<a
							href={resolve('/[slug]', { slug: 'identity-verification' })}
							target="_blank"
							rel="noopener">Read the notice</a
						></span
					>
				</label>
			{/if}
		{/if}
	</main>

	{#if environmentId}
		<div class="dock">
			{#if phase === 'loaderror'}
				<Button fullWidth onclick={loadStatus}>Try again</Button>
			{:else if phase === 'idle' || phase === 'starting'}
				<Button fullWidth loading={busy} disabled={!consented} onclick={start}
					>Start verifying</Button
				>
			{:else if phase === 'inprogress'}
				<Button fullWidth variant="secondary" onclick={start}>Open the window again</Button>
			{:else if phase === 'failed'}
				<Button fullWidth onclick={start}>Try again</Button>
			{:else if phase === 'slow'}
				<Button fullWidth onclick={checkAgain}>Check again</Button>
			{/if}
			{#if next && phase !== 'checking'}
				<div class="back">
					<Button
						fullWidth={phase === 'verified'}
						variant={phase === 'verified' ? 'primary' : 'ghost'}
						size={phase === 'verified' ? 'lg' : 'sm'}
						href={next}>Back to my trip</Button
					>
				</div>
			{/if}
		</div>
	{:else if next}
		<div class="dock">
			<Button fullWidth variant="secondary" href={next}>Back to my trip</Button>
		</div>
	{/if}
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.serif {
		font-family: var(--bg-serif);
		font-weight: 400;
		font-optical-sizing: auto;
		letter-spacing: -0.03em;
	}
	em {
		font-style: italic;
		color: var(--bg-accent);
	}
	.screen {
		display: flex;
		flex-direction: column;
		max-width: 480px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 8px 20px 0;
		box-sizing: border-box;
	}
	.content {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		gap: 14px;
		padding-bottom: 12px;
	}
	h1 {
		margin: 4px 0 4px;
		font-size: 36px;
		line-height: 1;
	}
	h1:focus {
		outline: none;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.meta {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.seal {
		color: var(--bg-verified);
		margin-top: 32px;
	}
	.card {
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.steps {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 8px 0 0;
		padding: 8px 16px;
		list-style: none;
	}
	.steps li {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 48px;
		font-size: 15px;
	}
	.n {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		font-size: 13px;
		font-variant-numeric: tabular-nums;
	}
	.dock {
		position: sticky;
		bottom: 0;
		margin: 0 -20px;
		padding: 16px 20px max(24px, env(safe-area-inset-bottom));
		background: linear-gradient(to top, var(--bg-ground) 70%, transparent);
	}
	.consent {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
		cursor: pointer;
	}
	.consent input {
		flex-shrink: 0;
		width: 20px;
		height: 20px;
		margin: 1px 0 0;
		accent-color: var(--bg-accent);
	}
	.consent a {
		color: inherit;
		text-underline-offset: 3px;
	}
	.back {
		display: flex;
		justify-content: center;
		margin-top: 8px;
	}
</style>
