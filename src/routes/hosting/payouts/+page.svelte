<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { refreshAll } from '$app/navigation';
	import { describeError } from '#lib/cashback/cashbackErrors.ts';
	import { startPayoutOnboarding, type PayoutStatus } from '#lib/cashback/payouts.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import HubPage from '#lib/components/HubPage.svelte';
	import PayoutMoney from '#lib/components/PayoutMoney.svelte';
	import PayoutSteps from '#lib/components/PayoutSteps.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let loaded = $state.raw<Awaited<PageProps['data']['status']> | null>(null);

	$effect(() => {
		const pending = data.status;
		void pending.then((found) => {
			if (pending === data.status) loaded = found;
		});
	});

	const payouts = $derived(loaded?.payouts ?? null);
	let opening = $state(false);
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
</script>

<HubPage title="Payouts">
	{#if !loaded}
		<div class="layout" role="status" aria-label="Loading payouts">
			<Skeleton height="248px" radius="var(--bg-radius-action-card)" />
		</div>
	{:else if !payouts}
		<ProblemScreen error={loaded.error} onretry={refreshAll} />
	{:else}
		<div class="layout">
			{#if !payouts.ready}{@render account(payouts)}{/if}

			{#await data.activity}
				{#if payouts.hasAccount}
					<div class="money" aria-busy="true">
						<p class="hidden" role="status">Loading your money from Stripe</p>
						<Skeleton height="248px" radius="var(--bg-radius-action-card)" />
						<Skeleton height="332px" radius="var(--bg-radius-action-card)" />
					</div>
				{/if}
				{#if payouts.ready}{@render account(payouts)}{/if}
				<div class="steps"><PayoutSteps {payouts} activity={null} /></div>
			{:then activity}
				{#if payouts.hasAccount || activity?.stays.length}
					<div class="money">
						{#if activity}
							<PayoutMoney {activity} ready={payouts.ready} />
						{:else}
							<section class="block bg-panel" role="alert">
								<p>We could not get your money from Stripe just now.</p>
								<Button variant="secondary" size="md" onclick={() => refreshAll()}>Try again</Button
								>
							</section>
						{/if}
					</div>
				{/if}
				{#if payouts.ready}{@render account(payouts)}{/if}
				<div class="steps"><PayoutSteps {payouts} {activity} /></div>
			{/await}
		</div>
	{/if}
</HubPage>

{#snippet account(status: PayoutStatus)}
	<section class="block account bg-panel" aria-labelledby="account-title">
		<h2 id="account-title">
			{#if status.ready}Payouts are on{:else}Get paid{/if}
		</h2>
		<p>
			{#if status.ready}
				Stripe holds your bank details and sends your money.
			{:else if status.hasAccount}
				Stripe still needs some details before it can pay you. We hold your payouts until then.
			{:else}
				Set up your account with Stripe so we can send your money. We hold your payouts until then.
			{/if}
		</p>
		<div class="bg-panel-flush">
			<Button
				variant={status.ready ? 'secondary' : 'primary'}
				size="md"
				loading={opening}
				onclick={setUp}
			>
				{status.ready
					? 'Update payout details'
					: status.hasAccount
						? 'Finish setup'
						: 'Set up payouts'}
			</Button>
		</div>
		<ErrorToast message={error} />
	</section>
{/snippet}

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
		width: 100%;
		max-width: 1120px;
	}
	.layout:not(:has(.money)) {
		max-width: 560px;
	}
	.money {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	.block {
		align-items: flex-start;
	}
	h2 {
		margin: 0;
		font-size: 17px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	@media (min-width: 960px) {
		.layout:has(.money) {
			grid-template-columns: minmax(0, 1.6fr) minmax(300px, 1fr);
			grid-template-rows: auto 1fr;
			grid-template-areas: 'money account' 'money steps';
			column-gap: 16px;
			align-items: start;
		}
		.layout:has(.money) .money {
			grid-area: money;
		}
		.layout:has(.money) .account {
			grid-area: account;
		}
		.layout:has(.money) .steps {
			grid-area: steps;
		}
	}
</style>
