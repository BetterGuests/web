<script lang="ts">
	import type { PageProps } from './$types';
	import { refreshAll } from '$app/navigation';
	import { Button, TopBar } from '#lib/brand/index.ts';
	import { describeError } from '#lib/cashback/cashbackErrors.ts';
	import { startPayoutOnboarding } from '#lib/cashback/payouts.ts';

	let { data }: PageProps = $props();

	const payouts = $derived(data.payouts);
	let opening = $state(false);
	let retrying = $state(false);
	let error = $state('');

	async function setUp() {
		opening = true;
		error = '';
		try {
			window.location.assign(await startPayoutOnboarding());
		} catch (failure) {
			error = describeError(failure);
			opening = false;
		}
	}

	async function retry() {
		retrying = true;
		await refreshAll();
		retrying = false;
	}
</script>

<svelte:head>
	<title>Payouts · BetterGuests</title>
</svelte:head>

<div class="screen">
	<TopBar backHref="/hosting/reviews-waiting" title="Payouts" />

	<main class="content">
		{#if !payouts}
			<h1>We could not <em>load this.</em></h1>
			<section class="card" role="alert">
				<p class="lede">{describeError(data.error)}</p>
				<Button size="md" loading={retrying} onclick={retry}>Try again</Button>
			</section>
		{:else}
			<h1>
				{#if payouts.ready}Payouts are <em>on.</em>{:else}Get <em>paid.</em>{/if}
			</h1>
			<section class="card">
				<p class="lede">
					You are paid after review closes, 72 hours after checkout. Your payout is what the guest
					paid, minus our {payouts.feePercent}% fee and any cash back they earned.
				</p>
				<p class="lede">
					Cash back is up to $150 per stay, and never more than 25% of what the guest paid.
				</p>
				{#if !payouts.ready}
					<p class="lede">
						{payouts.hasAccount
							? 'Stripe still needs some details before it can pay you.'
							: 'Set up your account with Stripe so we can send your money.'}
					</p>
				{/if}
				<Button size="md" loading={opening} onclick={setUp}>
					{payouts.ready
						? 'Update payout details'
						: payouts.hasAccount
							? 'Finish setup'
							: 'Set up payouts'}
				</Button>
				{#if error}<p class="error" role="alert">{error}</p>{/if}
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
	.screen {
		max-width: 560px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 8px 20px max(24px, env(safe-area-inset-bottom));
		box-sizing: border-box;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	h1 {
		margin: 4px 0 0;
		font-size: 36px;
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1;
	}
	em {
		font-style: italic;
		color: var(--bg-accent);
	}
	.card {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
		padding: 16px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
</style>
