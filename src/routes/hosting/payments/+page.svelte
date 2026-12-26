<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { formatRange } from '#lib/api/bookings.ts';
	import {
		getHostPaymentsStage,
		getHostPayouts,
		openBankDetails,
		startPaymentsSignUp
	} from '#lib/api/hostPayments.ts';
	import { readString } from '#lib/api/json.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import HostPayoutSummary from '#lib/components/HostPayoutSummary.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import {
		hostPaymentsCopy,
		signUpProblem,
		type HostPaymentsStage
	} from '#lib/stays/hostPayments.ts';
	import type { HostPayout } from '#lib/stays/hostPayouts.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	const UNAUTHORIZED = 401;
	const JOIN_PATH = '/onboarding/step-1-join';

	let stage = $state<HostPaymentsStage>();
	let payouts = $state<HostPayout[]>([]);
	let loading = $state(true);
	let leaving = $state(false);

	const copy = $derived(stage && hostPaymentsCopy(stage));

	async function load() {
		loading = true;
		try {
			[stage, payouts] = await Promise.all([getHostPaymentsStage(), getHostPayouts()]);
		} catch (error) {
			stage = undefined;
			if (failureOf(error).status === UNAUTHORIZED) {
				await goto(resolve(JOIN_PATH as '/'), { replace: true });
			}
		} finally {
			loading = false;
		}
	}

	async function openStripe(link: () => Promise<string>) {
		if (leaving) return;
		leaving = true;
		try {
			window.location.assign(await link());
		} catch (error) {
			leaving = false;
			showToast(signUpProblem(readString(error, 'code')));
			await load();
		}
	}

	function handlePageShow(event: PageTransitionEvent) {
		if (!event.persisted) return;
		leaving = false;
		void load();
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:window onpageshow={handlePageShow} />

<PageShell title="Get paid" narrow onrefresh={load}>
	{#if copy}
		<section class="card" aria-live="polite" aria-busy={loading}>
			<h2>{copy.title}</h2>
			<p>{copy.detail}</p>
			{#if stage !== 'off'}
				<p>We pay you 24 hours after each check-in. Stripe collects your bank details.</p>
			{/if}
			{#if copy.action}
				<Button
					variant="ghost"
					fullWidth
					loading={leaving}
					onclick={() => openStripe(startPaymentsSignUp)}
				>
					{copy.action}
				</Button>
			{:else if stage === 'ready'}
				<Button
					variant="ghost"
					fullWidth
					loading={leaving}
					onclick={() => openStripe(openBankDetails)}
				>
					Change bank details
				</Button>
			{/if}
		</section>
		{#if payouts.length}
			<section class="payouts" aria-labelledby="payouts-heading">
				<h2 id="payouts-heading">Your payouts</h2>
				<ul>
					{#each payouts as payout (payout.bookingId)}
						<li class="card">
							<div>
								<h3>{payout.listingTitle}</h3>
								<p>{formatRange(payout.startsOn, payout.endsOn)}</p>
							</div>
							<HostPayoutSummary {payout} />
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{:else if loading}
		<div class="card" role="status" aria-busy="true" aria-label="Loading your payment status">
			<Skeleton width="55%" height="24px" radius="6px" />
			<Skeleton width="80%" height="22px" radius="6px" />
			<Skeleton height="22px" radius="6px" />
			<Skeleton height="56px" radius="999px" />
		</div>
	{:else}
		<RetryCard message="We could not load your payment status." busy={false} onretry={load} />
	{/if}
</PageShell>

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
	}
	.payouts {
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin-top: 32px;
	}
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
		gap: 16px;
		height: fit-content;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		box-sizing: border-box;
		height: 100%;
	}
	h3 {
		margin: 0;
		font-size: 16px;
		font-weight: 600;
		line-height: 1.3;
	}
	h2 {
		margin: 0;
		font-size: 20px;
		font-weight: 600;
		line-height: 1.2;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.45;
		text-wrap: pretty;
	}
</style>
