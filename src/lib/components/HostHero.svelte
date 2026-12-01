<script lang="ts">
	import { onMount } from 'svelte';
	import { formatMoney, type BookingDetail } from '#lib/api/bookings.ts';
	import { getPayoutActivity } from '#lib/cashback/payouts.ts';
	import { longMonth, shortMonth } from '#lib/payouts/chart.ts';
	import type { MonthEarned } from '#lib/payouts/earnings.ts';
	import { localDay } from '#lib/stays/hostDashboard.ts';
	import { hostSummary } from '#lib/stays/hostSummary.ts';

	interface Props {
		bookings: readonly BookingDetail[];
	}

	let { bookings }: Props = $props();

	const MONTHS_SHOWN = 12;

	let earnings = $state.raw<readonly MonthEarned[]>([]);

	const today = localDay(new Date());
	const summary = $derived(hostSummary(bookings, today));
	const months = $derived(earnings.slice(-MONTHS_SHOWN));
	const peak = $derived(Math.max(1, ...months.map((month) => month.revenueCents)));
	const monthName = new Date().toLocaleDateString('en-US', { month: 'long' });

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

<section class="hero" aria-label="Booked in {monthName}">
	<div class="figure">
		<p class="label">Booked in {monthName}</p>
		<p class="amount">
			<span class="symbol">{symbol}</span>{parts.whole}{#if parts.cents}<span class="cents"
					>.{parts.cents}</span
				>{/if}
		</p>
		{#if summary.upcoming > 0}
			<p class="sub">{summary.upcoming} upcoming {summary.upcoming === 1 ? 'stay' : 'stays'}</p>
		{/if}
	</div>

	{#if months.some((month) => month.revenueCents > 0)}
		<ol class="bars" aria-label="Revenue by month">
			{#each months as month, index (month.month)}
				<li
					class:now={index === months.length - 1}
					title="{longMonth(month.month)}: {formatMoney(month.revenueCents, summary.currency)}"
				>
					<span class="bar" style:--h="{Math.max(month.revenueCents / peak, 0.04) * 100}%"></span>
					<span class="tick" aria-hidden="true">{shortMonth(month.month).charAt(0)}</span>
				</li>
			{/each}
		</ol>
	{/if}
</section>

<style>
	.hero {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 20px;
		padding: 22px 22px 16px;
		overflow: hidden;
		border-radius: var(--bg-radius-photo);
		background:
			radial-gradient(120% 140% at 0% 0%, rgba(255, 140, 70, 0.28), transparent 60%),
			color-mix(in srgb, var(--bg-accent) 66%, #1f0a00);
		box-shadow: inset 0 1px 0 rgba(255, 226, 205, 0.22);
		color: #fff4ec;
	}
	.figure {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.label,
	.amount,
	.sub {
		margin: 0;
	}
	.label {
		color: rgba(255, 236, 222, 0.78);
		font-size: 14px;
	}
	.amount {
		font-size: clamp(44px, 12vw, 64px);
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
	.sub {
		color: rgba(255, 236, 222, 0.78);
		font-size: 14px;
	}
	.bars {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
		gap: 6px;
		height: 96px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}
	.bar {
		display: block;
		width: 100%;
		max-width: 22px;
		height: calc(var(--h) * 0.72);
		min-height: 3px;
		border-radius: 6px;
		background: rgba(255, 226, 205, 0.38);
	}
	.now .bar {
		background: #fff4ec;
	}
	.tick {
		color: rgba(255, 236, 222, 0.6);
		font-size: 11px;
		line-height: 1;
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='light'])) .hero {
			background:
				radial-gradient(120% 140% at 0% 0%, rgba(255, 140, 70, 0.2), transparent 60%),
				color-mix(in srgb, var(--bg-accent) 52%, #140700);
			box-shadow: inset 0 1px 0 rgba(255, 226, 205, 0.16);
		}
	}
	:global(:root[data-theme='dark']) .hero {
		background:
			radial-gradient(120% 140% at 0% 0%, rgba(255, 140, 70, 0.2), transparent 60%),
			color-mix(in srgb, var(--bg-accent) 52%, #140700);
		box-shadow: inset 0 1px 0 rgba(255, 226, 205, 0.16);
	}
	@media (min-width: 720px) {
		.hero {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
			align-items: end;
			gap: 40px;
			padding: 28px 32px 22px;
		}
		.bars {
			height: 120px;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.bar {
			animation: rise 600ms var(--bg-card-ease) both;
		}
		@keyframes rise {
			from {
				height: 3px;
			}
		}
	}
</style>
