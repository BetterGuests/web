<script lang="ts">
	import { onMount } from 'svelte';
	import { formatMoney, type BookingDetail } from '#lib/api/bookings.ts';
	import { getPayoutActivity } from '#lib/cashback/payouts.ts';
	import PayoutLine from '#lib/components/PayoutLine.svelte';
	import { viewSeries, type MonthEarned } from '#lib/payouts/earnings.ts';
	import { localDay } from '#lib/stays/hostDashboard.ts';
	import { pastMonth } from '#lib/stays/hostSummary.ts';

	interface Props {
		bookings: readonly BookingDetail[];
		el?: HTMLElement;
	}

	let { bookings, el = $bindable() }: Props = $props();

	const MONTHS_SHOWN = 12;

	let earnings = $state.raw<readonly MonthEarned[]>([]);

	const summary = $derived(pastMonth(bookings, localDay(new Date())));
	const series = $derived(viewSeries(earnings.slice(-MONTHS_SHOWN), 'gross'));
	const currency = $derived(earnings.length > 0 ? 'USD' : summary.currency);

	const parts = $derived.by(() => {
		const [whole = '0', cents] = formatMoney(summary.bookedCents, summary.currency)
			.replace(/^[^\d]*/, '')
			.split('.');
		return { whole, cents };
	});
	const symbol = $derived(formatMoney(0, summary.currency).replace(/[\d.,\s]/g, ''));

	onMount(() => {
		getPayoutActivity().then(
			(activity) => {
				earnings = activity.earnings;
			},
			() => {
				earnings = [];
			}
		);
	});
</script>

<section class="hero host-hero" bind:this={el} aria-label="Earnings in the past month">
	<div class="inner">
		<div class="figure">
			<p class="amount">
				+<span class="symbol">{symbol}</span>{parts.whole}{#if parts.cents}<span class="cents"
						>.{parts.cents}</span
					>{/if}
			</p>
			<p class="label">in the past month</p>
		</div>
		{#if series.some((month) => month.cents > 0)}
			<div class="chart">
				<PayoutLine months={series} {currency} label="Revenue by month." compact />
			</div>
		{/if}
	</div>
</section>

<style>
	:global(html:has(.site-bar.over-photo):has(.host-hero)) {
		background:
			linear-gradient(var(--bg-ground), var(--bg-ground)) 0 240px / 100% 100% no-repeat,
			color-mix(in srgb, var(--bg-accent) 66%, #1f0a00);
	}
	.hero {
		--chart-line: #fff4ec;
		--chart-axis: rgba(255, 244, 236, 0.55);
		--chart-ring: color-mix(in srgb, var(--bg-accent) 66%, #1f0a00);
		box-sizing: border-box;
		width: 100%;
		padding: calc(env(safe-area-inset-top) + 88px) var(--bg-page-x) 0;
		background:
			radial-gradient(120% 140% at 0% 0%, rgba(255, 140, 70, 0.28), transparent 60%),
			color-mix(in srgb, var(--bg-accent) 66%, #1f0a00);
		box-shadow: inset 0 1px 0 rgba(255, 226, 205, 0.22);
		color: #fff4ec;
	}
	.inner {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 12px;
		max-width: 1104px;
		margin-inline: auto;
	}
	.figure {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}
	.label,
	.amount {
		margin: 0;
	}
	.label {
		color: rgba(255, 236, 222, 0.78);
		font-size: 15px;
	}
	.amount {
		font-size: clamp(48px, 13vw, 72px);
		font-weight: 500;
		letter-spacing: -0.05em;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.symbol {
		margin-right: 2px;
		font-size: 0.5em;
		vertical-align: 0.5em;
		opacity: 0.8;
	}
	.cents {
		font-size: 0.5em;
		opacity: 0.8;
	}
	.chart {
		min-width: 0;
		margin-inline: calc(-1 * var(--bg-page-x));
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='light'])) .hero {
			--chart-ring: color-mix(in srgb, var(--bg-accent) 52%, #140700);
			background:
				radial-gradient(120% 140% at 0% 0%, rgba(255, 140, 70, 0.2), transparent 60%),
				color-mix(in srgb, var(--bg-accent) 52%, #140700);
			box-shadow: inset 0 1px 0 rgba(255, 226, 205, 0.16);
		}
	}
	:global(:root[data-theme='dark']) .hero {
		--chart-ring: color-mix(in srgb, var(--bg-accent) 52%, #140700);
		background:
			radial-gradient(120% 140% at 0% 0%, rgba(255, 140, 70, 0.2), transparent 60%),
			color-mix(in srgb, var(--bg-accent) 52%, #140700);
		box-shadow: inset 0 1px 0 rgba(255, 226, 205, 0.16);
	}
	@media (min-width: 720px) {
		.hero {
			padding-bottom: 8px;
		}
		.chart {
			margin-inline: 0;
		}
		.inner {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
			align-items: end;
			gap: 40px;
			padding-inline: 24px;
		}
	}
</style>
