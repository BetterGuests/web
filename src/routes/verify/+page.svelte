<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import type { PageProps } from './$types';
	import { page } from '$app/state';
	import { onDestroy, onMount } from 'svelte';
	import { BrandLoader, Button, TopBar } from '#lib/brand/index.ts';
	import { celebrateVerified } from '#lib/content/verifiedBadge.svelte.ts';
	import { ApiError } from '#lib/api/api.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { grantBiometricConsent } from '#lib/content/biometricConsent.ts';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { safeNextPath } from '#lib/auth/paths.ts';
	import { isHostingReturn, verifyBackLink } from '#lib/auth/hostGate.ts';
	import {
		getVerificationStatus,
		openIdentityFlow,
		startHandoff,
		startInquiry
	} from '#lib/auth/persona.ts';
	import {
		CLOSED_WINDOW_CHECKS,
		HANDOFF_LINK_LIFETIME_MS,
		OPEN_WINDOW_CHECKS,
		watchIdCheck,
		type CheckSchedule,
		type IdCheckWatch
	} from '#lib/auth/idCheckWatch.ts';
	import SandQr from '#lib/components/SandQr.svelte';
	import IdOnboarding from '#lib/components/IdOnboarding.svelte';
	import type { PersonaClient, VerificationStatus } from '#lib/auth/types.ts';

	const CHECK_DELAYS_MS = [2000, 4000, 8000, 16000];
	const HANDOFF_POLL_MS = 3000;
	const SLOW_CHECK_MS = 20000;
	const DESKTOP_QUERY = '(pointer: fine) and (min-width: 768px)';
	const HTTP_CONFLICT = 409;

	let { data }: PageProps = $props();

	type Phase =
		| 'loading'
		| 'loaderror'
		| 'idle'
		| 'starting'
		| 'inprogress'
		| 'handoff'
		| 'checking'
		| 'slow'
		| 'verified'
		| 'review'
		| 'failed';

	let phase = $state<Phase>('loading');
	let message = $state('');
	let cancelled = $state(false);
	let consented = $state(false);
	let desktop = $state(false);
	let handoffLink = $state('');
	let vanishing = $state(false);
	let stopped = false;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let client: PersonaClient | undefined;
	let inquiryId = '';
	let watch: IdCheckWatch | undefined;
	let linkExpiresAt = 0;
	let linkExpired = $state(false);

	const next = $derived(safeNextPath(page.url.searchParams.get('next')));
	const environmentId = $derived(data.personaEnvironmentId);

	const back = $derived(next ? verifyBackLink(next, phase === 'verified') : null);

	const FAILURE_COPY: Partial<Record<VerificationStatus, string>> = {
		failed: 'We could not check your ID this time.',
		declined: 'We could not accept that ID.',
		expired: 'The check ran out of time.'
	};

	onDestroy(() => {
		stopped = true;
		clearTimeout(timer);
		watch?.stop();
		client?.destroy();
	});

	function watchWindow(schedule: CheckSchedule) {
		watch?.stop();
		watch = watchIdCheck({
			...schedule,
			read: async () => (await getVerificationStatus(inquiryId)).status,
			onSettled: (status) => {
				client?.destroy();
				client = undefined;
				cancelled = false;
				applyStatus(status, true);
			}
		});
	}

	function watchHandoff() {
		linkExpired = Date.now() >= linkExpiresAt;
		clearTimeout(timer);
		timer = setTimeout(
			() => {
				void pollHandoff();
			},
			linkExpired ? SLOW_CHECK_MS : HANDOFF_POLL_MS
		);
	}

	async function pollHandoff() {
		if (stopped || phase !== 'handoff') return;
		try {
			const { status } = await getVerificationStatus(inquiryId);
			if (status === 'completed') {
				if (linkExpired) celebrate();
				else vanishing = true;
				return;
			}
			if (applyStatus(status)) return;
		} catch {
			message = '';
		}
		watchHandoff();
	}

	function reopen() {
		if (client) client.open();
		else void start(true);
	}

	async function start(onThisComputer: boolean) {
		if (!consented || phase === 'starting') return;
		client?.destroy();
		client = undefined;
		message = '';
		cancelled = false;
		clearTimeout(timer);
		watch?.stop();
		vanishing = false;
		phase = 'starting';
		try {
			await grantBiometricConsent();
			if (desktop && !onThisComputer) {
				const handoff = await startHandoff({ replace: true });
				inquiryId = handoff.inquiryId;
				if (!handoff.oneTimeLink) {
					checkLater(0);
					return;
				}
				handoffLink = handoff.oneTimeLink;
				linkExpiresAt = Date.now() + HANDOFF_LINK_LIFETIME_MS;
				phase = 'handoff';
				watchHandoff();
				return;
			}
			const inquiry = await startInquiry({ replace: true });
			inquiryId = inquiry.inquiryId;
			if (!inquiry.sessionToken) {
				checkLater(0);
				return;
			}
			if (!environmentId) throw new Error('Verification is not set up yet.');
			client = await openIdentityFlow({
				environmentId,
				inquiry,
				onComplete: finishFlow,
				onCancel: () => {
					cancelled = true;
					phase = 'idle';
					watchWindow(CLOSED_WINDOW_CHECKS);
				},
				onError: (text) => {
					watch?.stop();
					message = text;
					phase = 'failed';
				}
			});
			phase = 'inprogress';
			watchWindow(OPEN_WINDOW_CHECKS);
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

	function celebrate() {
		phase = 'verified';
		celebrateVerified();
	}

	function applyStatus(status: VerificationStatus, fresh = false) {
		const failureCopy = FAILURE_COPY[status];
		if (status === 'completed') {
			if (fresh) celebrate();
			else phase = 'verified';
		} else if (status === 'needs_review') phase = 'review';
		else if (failureCopy) {
			message = failureCopy;
			phase = 'failed';
		} else return false;
		return true;
	}

	let failure = $state<unknown>(null);

	async function loadStatus() {
		phase = 'loading';
		message = '';
		try {
			const { status, verified } = await getVerificationStatus();
			if (verified && status !== 'needs_review') phase = 'verified';
			else if (!applyStatus(status)) phase = 'idle';
		} catch (error) {
			message = error instanceof Error ? error.message : 'Something went wrong. Try again.';
			failure = error;
			phase = 'loaderror';
		}
	}

	function checkNowIfWaiting() {
		if (document.visibilityState !== 'visible') return;
		if (phase === 'inprogress' || (phase === 'idle' && cancelled)) watch?.checkNow();
		if (phase === 'slow') {
			clearTimeout(timer);
			void runCheck(CHECK_DELAYS_MS.length);
		} else if (phase === 'handoff') {
			clearTimeout(timer);
			void pollHandoff();
		}
	}

	onMount(() => {
		desktop = window.matchMedia(DESKTOP_QUERY).matches;
		if (environmentId) void loadStatus();
		document.addEventListener('visibilitychange', checkNowIfWaiting);
		return () => {
			document.removeEventListener('visibilitychange', checkNowIfWaiting);
		};
	});

	function finishFlow(flowStatus: string) {
		watch?.stop();
		if (flowStatus === 'needs_review') phase = 'review';
		else checkLater(0);
	}

	async function runCheck(attempt: number) {
		if (stopped || (phase !== 'checking' && phase !== 'slow')) return;
		try {
			const { status } = await getVerificationStatus(inquiryId);
			if (applyStatus(status, true)) return;
		} catch (error) {
			message = error instanceof Error ? error.message : '';
		}
		checkLater(attempt + 1);
	}

	function checkLater(attempt: number) {
		phase = attempt < CHECK_DELAYS_MS.length ? 'checking' : 'slow';
		clearTimeout(timer);
		timer = setTimeout(() => {
			void runCheck(attempt);
		}, CHECK_DELAYS_MS[attempt] ?? SLOW_CHECK_MS);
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
	<TopBar backHref={back?.href ?? '/'} />

	<main class="content">
		{#if !environmentId}
			<h1 class="serif">Verification is <em>not set up yet.</em></h1>
			<p class="lede">Please try again later. We are still getting this ready.</p>
		{:else if phase === 'loading'}
			<BrandLoader />
		{:else if phase === 'loaderror'}
			<ProblemScreen error={failure} onretry={loadStatus} />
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
			<p class="lede">
				{isHostingReturn(next)
					? 'Next, show us the home is yours.'
					: 'You can now earn cash back on your stays.'}
			</p>
		{:else if phase === 'handoff' && linkExpired}
			<h1 class="serif">That code <em>ran out.</em></h1>
			<p class="lede" role="status">
				Get a new code to start again. If you already finished on your phone, this page will update.
			</p>
		{:else if phase === 'handoff'}
			<h1 class="serif">Scan with <em>your phone.</em></h1>
			<p class="lede" role="status">
				Point your phone camera at this code. Finish the steps there. This page updates when you are
				done.
			</p>
			<SandQr
				link={handoffLink}
				vanish={vanishing}
				onvanished={() => {
					vanishing = false;
					celebrate();
				}}
			/>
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
		{:else if phase === 'idle' || phase === 'starting'}
			{#if cancelled}
				<p class="lede">You closed the window. You can start again any time.</p>
			{/if}
			<IdOnboarding
				bind:consented
				busy={phase === 'starting'}
				startLabel={desktop ? 'Show QR code' : 'Start verifying'}
				onstart={() => {
					void start(false);
				}}
			/>
		{:else}
			<h1 class="serif">Verify to <em>earn it back.</em></h1>
			<p class="meta" role="status">Finish the steps in the window that opened.</p>
		{/if}
	</main>

	{#if environmentId && phase !== 'loaderror'}
		<div class="dock">
			{#if phase === 'handoff'}
				{#if linkExpired}
					<Button
						fullWidth
						onclick={() => {
							void start(false);
						}}>Get a new code</Button
					>
				{/if}
				<Button
					fullWidth
					variant="secondary"
					onclick={() => {
						void start(true);
					}}>Use this computer instead</Button
				>
			{:else if phase === 'inprogress'}
				<Button fullWidth variant="secondary" onclick={reopen}>Open the window again</Button>
			{:else if phase === 'failed'}
				<Button
					fullWidth
					onclick={() => {
						void start(false);
					}}>Try again</Button
				>
			{:else if phase === 'slow'}
				<Button fullWidth onclick={checkAgain}>Check again</Button>
			{/if}
			{#if back && phase !== 'checking'}
				<div class="back">
					<Button
						fullWidth={phase === 'verified'}
						variant={phase === 'verified' ? 'primary' : 'ghost'}
						size={phase === 'verified' ? 'lg' : 'sm'}
						href={back.href}>{back.label}</Button
					>
				</div>
			{/if}
		</div>
	{:else if back}
		<div class="dock">
			<Button fullWidth variant="secondary" href={back.href}>{back.label}</Button>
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
		font-family: var(--bg-sans);
		font-weight: 500;
		font-optical-sizing: auto;
		letter-spacing: -0.06em;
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
	.dock {
		position: sticky;
		bottom: 0;
		margin: 0 -20px;
		padding: 16px 20px max(24px, env(safe-area-inset-bottom));
		background: linear-gradient(to top, var(--bg-ground) 70%, transparent);
	}
	.back {
		display: flex;
		justify-content: center;
		margin-top: 8px;
	}
</style>
