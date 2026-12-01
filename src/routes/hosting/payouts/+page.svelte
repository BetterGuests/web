<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { refreshAll } from '$app/navigation';
	import { describeError } from '#lib/cashback/cashbackErrors.ts';
	import { startPayoutOnboarding, type PayoutStatus } from '#lib/cashback/payouts.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import HubDetailSkeleton from '#lib/components/HubDetailSkeleton.svelte';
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
		<div role="status" aria-label="Loading payouts">
			<HubDetailSkeleton view="payouts" heading={false} />
		</div>
	{:else if !payouts}
		<ProblemScreen error={loaded.error} onretry={refreshAll} />
	{:else}
		<div class="layout">
			{#if !payouts.ready}{@render account(payouts)}{/if}

			{#await data.activity}
				{#if payouts.hasAccount}
					<div class="money" aria-busy="true">
						<p class="hidden" role="status">Loading your Stripe balance</p>
						<Skeleton height="248px" radius="var(--bg-radius-chip)" />
						<Skeleton height="332px" radius="var(--bg-radius-chip)" />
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
							<section class="block" role="alert">
								<p>We could not load your Stripe payouts.</p>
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
	<section class="block account" aria-labelledby="account-title">
		<h2 id="account-title">
			{#if status.ready}Payouts are on{:else}Get paid{/if}
		</h2>
		{#if !status.ready}
			<p>We hold your payouts until Stripe has your details.</p>
		{/if}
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
		<ErrorToast message={error} />
	</section>
{/snippet}

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 32px;
		width: 100%;
		max-width: 1120px;
	}
	.layout:not(:has(.money)) {
		max-width: 560px;
	}
	.money {
		display: flex;
		flex-direction: column;
		gap: 32px;
		min-width: 0;
	}
	.block {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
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
	.money ~ .account,
	.steps {
		padding-top: 32px;
		border-top: 1px solid var(--bg-hairline);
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
			column-gap: 64px;
			align-items: start;
		}
		.layout:has(.money) .money {
			grid-area: money;
		}
		.layout:has(.money) .account {
			grid-area: account;
			padding-top: 0;
			border-top: 0;
		}
		.layout:has(.money) .steps {
			grid-area: steps;
		}
	}
</style>
