<script lang="ts">
	import { formatMoney } from '#lib/api/bookings.ts';
	import type { MonthSent } from '#lib/payouts/activity.ts';
	import {
		axisMoney,
		buildChart,
		longMonth,
		nearestIndex,
		shortMonth,
		showsMonthLabel
	} from '#lib/payouts/chart.ts';

	interface Props {
		months: readonly MonthSent[];
		currency: string;
	}

	let { months, currency }: Props = $props();

	const HEIGHT = 220;
	const MARGIN = { left: 48, right: 14, top: 16, bottom: 28 };
	const LABEL_OFFSET = 8;

	let width = $state(0);
	let picked = $state<number | null>(null);

	const chart = $derived(buildChart(months, { width, height: HEIGHT, ...MARGIN }));
	const active = $derived(picked === null ? undefined : chart.points[picked]);
	const marked = $derived(active ?? chart.points.at(-1));
	const tooltipLeft = $derived(active ? Math.min(Math.max(active.x, 72), width - 72) : 0);

	function point(event: PointerEvent) {
		const box = (event.currentTarget as Element).getBoundingClientRect();
		picked = nearestIndex(chart.points, event.clientX - box.left);
	}

	function step(event: KeyboardEvent) {
		const last = chart.points.length - 1;
		const from = picked ?? last;
		const moves: Record<string, number> = {
			ArrowLeft: Math.max(from - 1, 0),
			ArrowRight: Math.min(from + 1, last),
			Home: 0,
			End: last
		};
		const next = moves[event.key];
		if (event.key === 'Escape') picked = null;
		if (next === undefined) return;
		event.preventDefault();
		picked = next;
	}
</script>

<div class="chart" bind:clientWidth={width}>
	{#if width}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<svg
			{width}
			height={HEIGHT}
			role="img"
			aria-label="Line of money sent to your bank each month. Use the arrow keys to read each month."
			tabindex="0"
			onpointermove={point}
			onpointerdown={point}
			onpointerleave={() => (picked = null)}
			onfocus={() => (picked = chart.points.length - 1)}
			onblur={() => (picked = null)}
			onkeydown={step}
		>
			{#each chart.ticks as tick (tick.cents)}
				<line class="grid" x1={MARGIN.left} x2={width - MARGIN.right} y1={tick.y} y2={tick.y} />
				<text class="axis" x={MARGIN.left - LABEL_OFFSET} y={tick.y + 4} text-anchor="end"
					>{axisMoney(tick.cents, currency)}</text
				>
			{/each}
			{#each chart.points as item, index (item.month)}
				{#if showsMonthLabel(index, chart.points.length, width - MARGIN.left - MARGIN.right)}
					<text class="axis" x={item.x} y={HEIGHT - LABEL_OFFSET} text-anchor="middle"
						>{shortMonth(item.month)}</text
					>
				{/if}
			{/each}
			<path class="area" d={chart.area} />
			<path class="line" d={chart.line} pathLength="1" />
			{#if active}
				<line
					class="cursor"
					x1={active.x}
					x2={active.x}
					y1={MARGIN.top}
					y2={HEIGHT - MARGIN.bottom}
				/>
			{/if}
			{#if marked}
				<circle class="dot" class:resting={!active} cx={marked.x} cy={marked.y} r="5" />
			{/if}
		</svg>
		{#if active}
			<p class="tooltip" style:left="{tooltipLeft}px" aria-live="polite">
				<strong>{formatMoney(active.sentCents, currency)}</strong>
				<span>{longMonth(active.month)}</span>
			</p>
		{/if}
	{/if}
</div>

<details class="table">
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
	.chart {
		position: relative;
		width: 100%;
		min-width: 0;
		height: 220px;
	}
	svg {
		display: block;
		overflow: visible;
		touch-action: pan-y;
		border-radius: var(--bg-radius-chip);
	}
	svg:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.grid {
		stroke: var(--bg-hairline);
		stroke-width: 1;
	}
	.axis {
		fill: var(--bg-ink-3);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
	}
	.area {
		fill: var(--bg-accent);
		opacity: 0.1;
	}
	.line {
		fill: none;
		stroke: var(--bg-accent);
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.cursor {
		stroke: var(--bg-ink-3);
		stroke-width: 1;
	}
	.dot {
		fill: var(--bg-accent);
		stroke: var(--bg-card);
		stroke-width: 2;
	}
	.tooltip {
		position: absolute;
		top: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		margin: 0;
		padding: 6px 10px;
		border-radius: var(--bg-radius-chip);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		font-size: 13px;
		white-space: nowrap;
		pointer-events: none;
		transform: translate(-50%, -35%);
	}
	.tooltip span {
		color: var(--bg-ink-2);
	}
	.table {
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
	@media (prefers-reduced-motion: no-preference) {
		.line {
			stroke-dasharray: 1 1;
			animation: draw 1400ms var(--bg-card-ease) both;
		}
		.area {
			animation: appear 600ms ease-out 900ms backwards;
		}
		.dot.resting {
			animation: appear 240ms ease-out 1300ms backwards;
		}
	}
	@keyframes draw {
		from {
			stroke-dashoffset: 1;
		}
		to {
			stroke-dashoffset: 0;
		}
	}
	@keyframes appear {
		from {
			opacity: 0;
		}
	}
</style>
