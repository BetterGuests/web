<script lang="ts">
	import { formatMoney } from '#lib/api/bookings.ts';
	import { Segmented } from '#lib/brand/index.ts';
	import PayoutLine from '#lib/components/PayoutLine.svelte';
	import { shortMonth } from '#lib/payouts/chart.ts';
	import {
		sumEarnings,
		viewCents,
		viewSeries,
		type MonthEarned,
		type RevenueView
	} from '#lib/payouts/earnings.ts';

	interface Props {
		months: readonly MonthEarned[];
		currency: string;
	}

	let { months, currency }: Props = $props();

	const VIEWS = [
		{ value: 'gross', label: 'Gross' },
		{ value: 'net', label: 'Net' }
	];
	const LINE_LABELS: Record<RevenueView, string> = {
		gross: 'Line of gross revenue each month.',
		net: 'Line of net revenue each month, after the fee and money back to guests.'
	};

	let picked = $state('gross');

	const view = $derived<RevenueView>(picked === 'net' ? 'net' : 'gross');
	const total = $derived(sumEarnings(months));
	const anything = $derived(total.revenueCents > 0);

	const money = (cents: number) => formatMoney(cents, currency);
	const taken = (cents: number) => (cents > 0 ? `−${money(cents)}` : money(0));
</script>

<div class="earnings">
	{#if anything}
		<Segmented
			options={VIEWS}
			bind:value={picked}
			label="Revenue view"
			mode="radio"
			fullWidth={false}
		/>
	{/if}

	<div aria-live="polite">
		<p class="figure">{money(viewCents(total, view))} <span>in the last 12 months</span></p>
		{#if anything && view === 'net'}
			<dl>
				<div class="part">
					<dt>Gross</dt>
					<dd>{money(total.revenueCents)}</dd>
				</div>
				<div class="part">
					<dt>Better Guests fee</dt>
					<dd>{taken(total.feeCents)}</dd>
				</div>
				<div class="part">
					<dt>Money back to guests</dt>
					<dd>{taken(total.cashbackCents)}</dd>
				</div>
				<div class="part total">
					<dt>Net</dt>
					<dd>{money(total.earnedCents)}</dd>
				</div>
			</dl>
		{/if}
	</div>

	{#if anything}
		{#key view}
			<PayoutLine months={viewSeries(months, view)} {currency} label={LINE_LABELS[view]} />
		{/key}

		<details>
			<summary>See revenue by month as a table</summary>
			<div class="scroll">
				<table>
					<thead>
						<tr>
							<th scope="col">Month</th>
							<th scope="col">Gross</th>
							<th scope="col">Fee</th>
							<th scope="col">Money back</th>
							<th scope="col">Net</th>
						</tr>
					</thead>
					<tbody>
						{#each months as month (month.month)}
							<tr>
								<th scope="row">{shortMonth(month.month)} ’{month.month.slice(2, 4)}</th>
								<td>{money(month.revenueCents)}</td>
								<td>{taken(month.feeCents)}</td>
								<td>{taken(month.cashbackCents)}</td>
								<td>{money(month.earnedCents)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</details>

		<p class="note">
			Gross is what guests paid for their stays, after refunds. Net is what is left after our fee
			and money back to guests, which covers cash back and returned cleaning fees. Stays count in
			the month the guest checked out. Stays not yet sent are estimates, and stays on hold are left
			out.
		</p>
	{:else}
		<p class="note">Your chart starts with your first finished stay.</p>
	{/if}
</div>

<style>
	.earnings {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		min-width: 0;
	}
	.earnings > :global(:not(.bg-segmented)) {
		align-self: stretch;
	}
	p,
	dl,
	dd {
		margin: 0;
	}
	.figure {
		font-size: 28px;
		font-weight: 500;
		letter-spacing: -0.03em;
	}
	.figure span,
	.note,
	summary {
		color: var(--bg-ink-2);
		font-size: 14px;
		font-weight: 400;
		letter-spacing: 0;
		line-height: 1.45;
	}
	dl,
	table {
		font-variant-numeric: tabular-nums;
	}
	.part {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 8px 0;
		font-size: 14px;
	}
	dt {
		color: var(--bg-ink-2);
	}
	dd {
		white-space: nowrap;
	}
	.total {
		border-top: 2px solid currentColor;
		font-weight: 600;
	}
	.total dt {
		color: inherit;
	}
	summary {
		padding: 8px 0;
		cursor: pointer;
	}
	.scroll {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 14px;
	}
	th,
	td {
		padding: 8px 0 8px 12px;
		border-bottom: 1px solid var(--bg-hairline);
		font-weight: 400;
		text-align: right;
		white-space: nowrap;
	}
	th:first-child {
		padding-left: 0;
		text-align: left;
	}
	thead th {
		color: var(--bg-ink-3);
		vertical-align: bottom;
		white-space: normal;
	}
	@media (max-width: 480px) {
		table {
			font-size: 13px;
		}
		th,
		td {
			padding-left: 6px;
		}
	}
</style>
