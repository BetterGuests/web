<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatDay, formatMoney } from '#lib/api/bookings.ts';
	import { Button } from '#lib/brand/index.ts';
	import { payoutLines, payoutTitle, payoutWords, type StayPayout } from '#lib/payouts/stay.ts';

	interface Props {
		payout: StayPayout;
	}

	let { payout }: Props = $props();

	const money = (cents: number) => formatMoney(cents, payout.currency);
</script>

<section class="payout" aria-labelledby="stay-payout-title">
	<h2 id="stay-payout-title">{payoutTitle(payout)}</h2>
	<dl>
		{#each payoutLines(payout, money) as line (line.label)}
			<div class="line">
				<dt>{line.label}</dt>
				<dd>{line.amount}</dd>
			</div>
		{/each}
		<div class="line total">
			<dt>You get</dt>
			<dd>{money(payout.payoutCents)}</dd>
		</div>
	</dl>
	<p>{payoutWords(payout, formatDay(payout.reviewEndsOn))}</p>
	<Button variant="secondary" size="md" href={resolve('/hosting/payouts')}>Payouts</Button>
</section>

<style>
	.payout {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		padding-top: 32px;
		border-top: 1px solid var(--bg-hairline);
	}
	h2,
	dl,
	dd,
	p {
		margin: 0;
	}
	h2 {
		font-size: 22px;
		font-weight: 500;
		letter-spacing: -0.03em;
	}
	dl {
		width: 100%;
		max-width: 480px;
		font-variant-numeric: tabular-nums;
	}
	.line {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 8px 0;
		font-size: 15px;
		line-height: 1.45;
	}
	dt {
		color: var(--bg-ink-2);
	}
	dd {
		white-space: nowrap;
	}
	.total {
		align-items: baseline;
		margin-top: 4px;
		padding-top: 14px;
		border-top: 2px solid currentColor;
		font-weight: 600;
	}
	.total dt {
		color: inherit;
	}
	.total dd {
		font-size: 28px;
		letter-spacing: -0.03em;
	}
	p {
		max-width: 65ch;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.5;
	}
</style>
