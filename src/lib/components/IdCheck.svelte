<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { PersonaClient } from '#lib/auth/types.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Banner, Button } from '#lib/brand/index.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { BIOMETRIC_CONSENT_TEXT, grantBiometricConsent } from '#lib/content/biometricConsent.ts';
	import { ApiError } from '#lib/api/api.ts';
	import { getVerificationStatus, openIdentityFlow, startInquiry } from '#lib/auth/persona.ts';

	const HTTP_CONFLICT = 409;
	const CHECK_DELAYS_MS = [2000, 3000, 5000, 8000, 12000];
	const FAILED_STATUSES = new Set(['failed', 'declined', 'expired']);
	const STEPS = ['Confirm your phone, if asked', 'Take a photo of your ID', 'Take a selfie'];

	type Phase = 'idle' | 'starting' | 'inprogress' | 'checking' | 'review' | 'slow';

	interface Props {
		environmentId: string;
		replace?: boolean;
		onverified: () => void;
		onageneeded?: () => void;
	}

	let { environmentId, replace = false, onverified, onageneeded }: Props = $props();

	let phase = $state<Phase>('idle');
	let consented = $state(false);
	let cancelled = $state(false);
	let message = $state('');
	let client: PersonaClient | undefined;
	let stopped = false;
	let timer: ReturnType<typeof setTimeout> | undefined;

	const busy = $derived(phase === 'starting');

	onDestroy(() => {
		stopped = true;
		clearTimeout(timer);
		client?.destroy();
	});

	function finishFlow(status: string) {
		if (status === 'needs_review') phase = 'review';
		else checkLater(0);
	}

	async function checkStatus(attempt: number) {
		if (stopped) return;
		try {
			const result = await getVerificationStatus();
			if (result.verified) {
				onverified();
				return;
			}
			if (result.status === 'needs_review') {
				phase = 'review';
				return;
			}
			if (FAILED_STATUSES.has(result.status)) {
				message = 'We could not check your ID this time. Use a clear photo in good light.';
				phase = 'idle';
				return;
			}
		} catch {
			message = '';
		}
		if (attempt + 1 < CHECK_DELAYS_MS.length) checkLater(attempt + 1);
		else phase = 'slow';
	}

	function checkLater(attempt: number) {
		phase = 'checking';
		timer = setTimeout(() => {
			void checkStatus(attempt);
		}, CHECK_DELAYS_MS[attempt]);
	}

	async function start() {
		if (!consented || busy) return;
		message = '';
		cancelled = false;
		phase = 'starting';
		try {
			await grantBiometricConsent();
			const inquiry = await startInquiry({ replace });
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
					phase = 'idle';
				}
			});
			phase = 'inprogress';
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
	<p class="lead">
		{#if replace}
			Start a new check with a different ID. Your current check stays in place until the new one is
			done.
		{:else}
			We check that you are you. This keeps hosts and guests safe. It takes about 3 minutes.
		{/if}
	</p>

	{#if message}<Banner tone="error">{message}</Banner>{/if}
	{#if cancelled}<p class="lead">You closed the window. You can start again any time.</p>{/if}

	<ol
		class="steps"
		class:hidden={phase === 'checking' || phase === 'review' || phase === 'slow'}
		aria-label="What you will do"
	>
		{#each STEPS as step, index (step)}
			<li><span class="n">{index + 1}</span><span>{step}</span></li>
		{/each}
	</ol>

	{#if phase === 'checking'}
		<p class="lead" role="status">We are checking your ID. This usually takes under a minute.</p>
	{:else if phase === 'review'}
		<p class="lead" role="status">
			We need a closer look at your ID. This can take a day or so. We will let you know, and then
			you can book.
		</p>
	{:else if phase === 'slow'}
		<p class="lead" role="status">This is taking longer than usual.</p>
		<Button
			fullWidth
			onclick={() => {
				checkLater(0);
			}}>Check again</Button
		>
	{:else if phase === 'inprogress'}
		<p class="lead" role="status">Finish the steps in the window that opened.</p>
		<Button
			fullWidth
			variant="secondary"
			onclick={() => {
				void start();
			}}>Open the window again</Button
		>
	{:else}
		<label class="consent">
			<input type="checkbox" bind:checked={consented} />
			<span>
				{BIOMETRIC_CONSENT_TEXT}
				<a
					href={resolve('/[slug]', { slug: 'identity-verification' })}
					target="_blank"
					rel="noopener">Read the notice</a
				>
			</span>
		</label>
		<Button
			fullWidth
			loading={busy}
			disabled={!consented}
			onclick={() => {
				void start();
			}}>Start verifying</Button
		>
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
	.steps {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding: 8px 16px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		list-style: none;
	}
	.steps li {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 44px;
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
	.hidden {
		display: none;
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
</style>
