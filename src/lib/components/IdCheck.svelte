<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Banner } from '#lib/brand/index.ts';
	import IdOnboarding from '#lib/components/IdOnboarding.svelte';
	import TestIdSkip from '#lib/components/TestIdSkip.svelte';
	import type { IdCheckPurpose } from '#lib/content/idCheck.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { grantBiometricConsent } from '#lib/content/biometricConsent.ts';
	import { ApiError } from '#lib/api/api.ts';
	import { startInquiry } from '#lib/auth/persona.ts';
	import { leaveForIdCheck } from '#lib/auth/hostedFlow.ts';
	import { returnPath } from '#lib/auth/paths.ts';

	const HTTP_CONFLICT = 409;

	interface Props {
		replace?: boolean;
		purpose?: IdCheckPurpose;
		onverified: () => void;
		onageneeded?: () => void;
	}

	let { replace = false, purpose = 'earn', onverified, onageneeded }: Props = $props();

	let busy = $state(false);
	let consented = $state(false);
	let message = $state('');

	onMount(() => {
		const resumeAfterBackButton = (event: PageTransitionEvent) => {
			if (event.persisted) busy = false;
		};
		window.addEventListener('pageshow', resumeAfterBackButton);
		return () => {
			window.removeEventListener('pageshow', resumeAfterBackButton);
		};
	});

	async function start() {
		if (!consented || busy) return;
		message = '';
		busy = true;
		try {
			await grantBiometricConsent();
			const inquiry = await startInquiry({ replace });
			leaveForIdCheck(inquiry, returnPath(purpose === 'change' ? '/account' : null));
		} catch (error) {
			busy = false;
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
	<IdOnboarding
		{purpose}
		bind:consented
		{busy}
		startLabel="Start verifying"
		onstart={() => {
			void start();
		}}
	/>
	<TestIdSkip onskipped={onverified} />
</div>

<style>
	.check {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
</style>
