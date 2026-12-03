<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { getHostBilling, isPmsConnected, type HostBilling } from '#lib/api/hostBilling.ts';
	import { cardExpiry, cardLabel } from '#lib/billing/card.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import CardSetupForm from '#lib/components/CardSetupForm.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import OnboardingStepper from '#lib/components/OnboardingStepper.svelte';
	import PmsPrompt from '#lib/components/PmsPrompt.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	const UNAUTHORIZED = 401;
	const JOIN_PATH = '/onboarding/step-1-join';
	const DONE_PATH = '/hosting';

	let loading = $state(true);
	let failed = $state(false);
	let pmsConnected = $state(false);
	let billing = $state<HostBilling | null>(null);
	let changing = $state(false);

	async function load() {
		loading = true;
		failed = false;
		try {
			[pmsConnected, billing] = await Promise.all([isPmsConnected(), getHostBilling()]);
		} catch (error) {
			if (failureOf(error).status === UNAUTHORIZED) {
				await goto(resolve(JOIN_PATH as '/'), { replace: true });
				return;
			}
			failed = true;
		} finally {
			loading = false;
		}
	}

	async function refreshPms() {
		try {
			pmsConnected = await isPmsConnected();
		} catch (error) {
			showToast(failureOf(error).message || 'We could not check your property system.');
		}
	}

	function cardSaved(saved: HostBilling) {
		billing = saved;
		changing = false;
	}

	onMount(() => {
		void load();
	});
</script>

<div class="page">
	<header class="top"><Logo /></header>
	<div class="steps"><OnboardingStepper current="subscribe" /></div>

	<main class="main">
		{#if loading}
			<Skeleton height="220px" radius="var(--bg-radius-card)" />
		{:else if failed}
			<RetryCard message="We could not load this step." busy={false} onretry={load} />
		{:else if !pmsConnected}
			<h1>Connect your property system</h1>
			<p class="intro">Hosts list through a property system. Connect yours to continue.</p>
			<PmsPrompt framed headed={false} onimported={refreshPms} />
		{:else}
			<h1>Add a card</h1>
			<p class="intro">We charge 5% + 30¢ to this card when a booking confirms.</p>
			<section class="card">
				{#if billing?.hasCard && billing.card && !changing}
					<div class="saved">
						<strong>{cardLabel(billing.card)}</strong>
						<span>Expires {cardExpiry(billing.card)}</span>
					</div>
					{#if billing.onHold}
						<p class="error" role="alert">
							A booking fee did not go through. New bookings are paused until you update your card.
						</p>
					{/if}
					<div class="actions">
						<Button variant="ghost" onclick={() => (changing = true)}>Change card</Button>
						<Button href={resolve(DONE_PATH as '/')}>Continue</Button>
					</div>
				{:else}
					<CardSetupForm onsaved={cardSaved} />
					{#if changing}
						<Button variant="ghost" onclick={() => (changing = false)}>Back</Button>
					{/if}
				{/if}
			</section>
		{/if}
	</main>
</div>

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
		gap: 20px;
		max-width: 560px;
		margin: 32px auto 0;
	}
	h1 {
		margin: 0;
		font-size: clamp(32px, 6vw, 48px);
		font-weight: 600;
		line-height: 1.05;
		letter-spacing: -0.04em;
	}
	.intro {
		margin: -8px 0 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.45;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 20px;
		padding: 24px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
	}
	.saved {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.saved span {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
	.actions {
		display: flex;
		justify-content: space-between;
		gap: 12px;
	}
</style>
