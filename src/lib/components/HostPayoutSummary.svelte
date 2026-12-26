<script lang="ts">
	import { formatMoney } from '#lib/api/bookings.ts';
	import { openBankDetails } from '#lib/api/hostPayments.ts';
	import { readString } from '#lib/api/json.ts';
	import { Button } from '#lib/brand/index.ts';
	import { signUpProblem } from '#lib/stays/hostPayments.ts';
	import { hostPayoutCopy, type HostPayout } from '#lib/stays/hostPayouts.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	let { payout }: { payout: HostPayout } = $props();

	let leaving = $state(false);

	const money = (cents: number) => formatMoney(cents, payout.currency);
	const copy = $derived(hostPayoutCopy(payout, money(payout.payoutCents)));

	async function openStripe() {
		if (leaving) return;
		leaving = true;
		try {
			window.location.assign(await openBankDetails());
		} catch (error) {
			leaving = false;
			showToast(signUpProblem(readString(error, 'code')));
		}
	}

	function handlePageShow(event: PageTransitionEvent) {
		if (event.persisted) leaving = false;
	}
</script>

<svelte:window onpageshow={handlePageShow} />

<div class="payout">
	<strong>{copy.headline}</strong>
	<p>{copy.detail}</p>
	<dl>
		<div>
			<dt>Stay</dt>
			<dd>{money(payout.stayCents)}</dd>
		</div>
		<div>
			<dt>Our fee</dt>
			<dd>−{money(payout.feeCents)}</dd>
		</div>
		<div class="total">
			<dt>You get</dt>
			<dd>{money(payout.payoutCents)}</dd>
		</div>
	</dl>
	{#if copy.action}
		<div class="action">
			<Button variant="ghost" fullWidth loading={leaving} onclick={openStripe}>
				{copy.action}
			</Button>
		</div>
	{/if}
</div>

<style>
	.payout {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8px;
		width: 100%;
		font-size: 16px;
		line-height: 1.45;
	}
	strong {
		font-weight: 600;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		text-wrap: pretty;
	}
	dl {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: auto 0 0;
		padding-top: 8px;
	}
	dl > div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
	}
	dt {
		color: var(--bg-ink-2);
	}
	dd {
		margin: 0;
		font-variant-numeric: tabular-nums;
	}
	.total,
	.total dt {
		color: var(--bg-ink);
		font-weight: 600;
	}
</style>
