<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import type { PersonaClient } from '#lib/auth/types.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Banner, Button } from '#lib/brand/index.ts';
	import { celebrateVerified } from '#lib/content/verifiedBadge.svelte.ts';
	import IdOnboarding from '#lib/components/IdOnboarding.svelte';
	import {
		CLOSED_WINDOW_CHECKS,
		OPEN_WINDOW_CHECKS,
		watchIdCheck,
		type CheckSchedule,
		type IdCheckWatch
	} from '#lib/auth/idCheckWatch.ts';
	import type { IdCheckPurpose } from '#lib/content/idCheck.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { grantBiometricConsent } from '#lib/content/biometricConsent.ts';
	import { ApiError } from '#lib/api/api.ts';
	import { getVerificationStatus, openIdentityFlow, startInquiry } from '#lib/auth/persona.ts';
	import type { VerificationStatus } from '#lib/auth/types.ts';

	const HTTP_CONFLICT = 409;
	const CHECK_DELAYS_MS = [2000, 3000, 5000, 8000, 12000];
	const SLOW_CHECK_MS = 20000;
	const FAILED_STATUSES: ReadonlySet<VerificationStatus> = new Set([
		'failed',
		'declined',
		'expired'
	]);

	type Phase = 'idle' | 'starting' | 'inprogress' | 'checking' | 'review' | 'slow';

	interface Props {
		environmentId: string;
		replace?: boolean;
		purpose?: IdCheckPurpose;
		onverified: () => void;
		onageneeded?: () => void;
	}

	let {
		environmentId,
		replace = false,
		purpose = 'earn',
		onverified,
		onageneeded
	}: Props = $props();

	let phase = $state<Phase>('idle');
	let consented = $state(false);
	let cancelled = $state(false);
	let message = $state('');
	let client: PersonaClient | undefined;
	let inquiryId = '';
	let stopped = false;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let watch: IdCheckWatch | undefined;

	const busy = $derived(phase === 'starting');

	function checkNowIfWaiting() {
		if (document.visibilityState !== 'visible') return;
		if (phase === 'inprogress' || (phase === 'idle' && cancelled)) watch?.checkNow();
		if (phase !== 'slow') return;
		clearTimeout(timer);
		void checkStatus(CHECK_DELAYS_MS.length);
	}

	onMount(() => {
		document.addEventListener('visibilitychange', checkNowIfWaiting);
		return () => {
			document.removeEventListener('visibilitychange', checkNowIfWaiting);
		};
	});

	onDestroy(() => {
		stopped = true;
		clearTimeout(timer);
		watch?.stop();
		client?.destroy();
	});

	function applySettled(status: VerificationStatus): boolean {
		if (status === 'completed') {
			celebrateVerified();
			onverified();
		} else if (status === 'needs_review') {
			phase = 'review';
		} else if (FAILED_STATUSES.has(status)) {
			message = 'We could not check your ID this time. Use a clear photo in good light.';
			phase = 'idle';
		} else return false;
		return true;
	}

	function watchWindow(schedule: CheckSchedule) {
		watch?.stop();
		watch = watchIdCheck({
			...schedule,
			read: async () => (await getVerificationStatus(inquiryId)).status,
			onSettled: (status) => {
				client?.destroy();
				client = undefined;
				cancelled = false;
				applySettled(status);
			}
		});
	}

	function finishFlow(status: string) {
		watch?.stop();
		if (status === 'needs_review') phase = 'review';
		else checkLater(0);
	}

	async function checkStatus(attempt: number) {
		if (stopped || (phase !== 'checking' && phase !== 'slow')) return;
		try {
			const result = await getVerificationStatus(inquiryId);
			if (applySettled(result.status)) return;
		} catch {
			message = '';
		}
		checkLater(attempt + 1);
	}

	function checkLater(attempt: number) {
		phase = attempt < CHECK_DELAYS_MS.length ? 'checking' : 'slow';
		clearTimeout(timer);
		timer = setTimeout(() => {
			void checkStatus(attempt);
		}, CHECK_DELAYS_MS[attempt] ?? SLOW_CHECK_MS);
	}

	function reopen() {
		if (client) client.open();
		else void start();
	}

	async function start() {
		if (!consented || busy) return;
		client?.destroy();
		client = undefined;
		message = '';
		cancelled = false;
		watch?.stop();
		clearTimeout(timer);
		phase = 'starting';
		try {
			await grantBiometricConsent();
			const inquiry = await startInquiry({ replace });
			inquiryId = inquiry.inquiryId;
			if (!inquiry.sessionToken) {
				checkLater(0);
				return;
			}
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
					phase = 'idle';
				}
			});
			phase = 'inprogress';
			watchWindow(OPEN_WINDOW_CHECKS);
		} catch (error) {
			phase = 'idle';
			const returnTo = `${page.url.pathname}${page.url.search}`;
			if (ageConfirmationPath(error, returnTo)) {
				onageneeded?.();
				await goto(resolve(`/confirm-age?next=${encodeURIComponent(returnTo)}`));
				return;
			}
			if (error instanceof ApiError && error.status === HTTP_CONFLICT) {
				onverified();
				return;
			}
			message = error instanceof Error ? error.message : 'Something went wrong. Try again.';
		}
	}
</script>

<div class="check">
	{#if message}<Banner tone="error">{message}</Banner>{/if}
	{#if cancelled}<p class="lead">You closed the window. You can start again any time.</p>{/if}

	{#if phase === 'checking'}
		<p class="lead" role="status">We are checking your ID. This usually takes under a minute.</p>
	{:else if phase === 'review'}
		<p class="lead" role="status">
			We need a closer look at your ID. This can take a day or so. We will let you know, and then
			you can book.
		</p>
	{:else if phase === 'slow'}
		<p class="lead" role="status">This is taking longer than usual. We will keep checking.</p>
		<Button
			fullWidth
			onclick={() => {
				checkLater(0);
			}}>Check again</Button
		>
	{:else if phase === 'inprogress'}
		<p class="lead" role="status">Finish the steps in the window that opened.</p>
		<Button fullWidth variant="secondary" onclick={reopen}>Open the window again</Button>
	{:else}
		<IdOnboarding
			{purpose}
			bind:consented
			{busy}
			startLabel="Start verifying"
			onstart={() => {
				void start();
			}}
		/>
	{/if}
</div>

<style>
	.check {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.lead {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
</style>
