<script lang="ts">
	import { formatMoney } from '#lib/api/bookings.ts';
	import PayoutLine from '#lib/components/PayoutLine.svelte';
	import type { MonthSent } from '#lib/payouts/activity.ts';
	import { longMonth } from '#lib/payouts/chart.ts';

	interface Props {
		months: readonly MonthSent[];
		currency: string;
	}

	let { months, currency }: Props = $props();

	const values = $derived(months.map(({ month, sentCents }) => ({ month, cents: sentCents })));
</script>

<PayoutLine months={values} {currency} label="Line of money sent to your bank each month." />

<details>
	<summary>See each month as a table</summary>
	<table>
		<thead>
			<tr><th scope="col">Month</th><th scope="col">Sent to your bank</th></tr>
		</thead>
		<tbody>
			{#each months as month (month.month)}
				<tr>
					<th scope="row">{longMonth(month.month)}</th>
					<td>{formatMoney(month.sentCents, currency)}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</details>

<style>
	details {
		font-size: 14px;
	}
	summary {
		padding: 8px 0;
		color: var(--bg-ink-2);
		cursor: pointer;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 8px 0;
		border-bottom: 1px solid var(--bg-hairline);
		font-weight: 400;
		text-align: left;
	}
	thead th {
		color: var(--bg-ink-3);
	}
	td,
	thead th:last-child {
		text-align: right;
	}
</style>
