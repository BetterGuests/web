<script lang="ts">
	import { onMount } from 'svelte';
	import { formatMoney, type BookingDetail } from '#lib/api/bookings.ts';
	import { listHostBookings } from '#lib/api/hosting.ts';
	import { Button, Segmented, Skeleton } from '#lib/brand/index.ts';
	import { getPayoutActivity } from '#lib/cashback/payouts.ts';
	import PayoutLine from '#lib/components/PayoutLine.svelte';
	import type { PayoutActivity } from '#lib/payouts/activity.ts';
	import { sumEarnings, viewCents, viewSeries, type RevenueView } from '#lib/payouts/earnings.ts';
	import { localDay } from '#lib/stays/hostDashboard.ts';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import { hostSummary } from '#lib/stays/hostSummary.ts';

	interface Props {
		listings: readonly HostListing[];
	}

	let { listings }: Props = $props();

	const UNKNOWN = '–';
	const VIEWS = [
		{ value: 'gross', label: 'Gross' },
		{ value: 'net', label: 'Net' }
	];
	const LINE_LABELS: Record<RevenueView, string> = {
		gross: 'Line of gross revenue each month.',
		net: 'Line of net revenue each month, after the fee and money back to guests.'
	};

	let bookings = $state<BookingDetail[] | null>(null);
	let activity = $state.raw<PayoutActivity | null>(null);
	let activityFailed = $state(false);
	let picked = $state('gross');

	const view = $derived<RevenueView>(picked === 'net' ? 'net' : 'gross');

	const published = $derived(listings.filter((listing) => listing.published).length);
	const summary = $derived(bookings && hostSummary(bookings, localDay(new Date())));
	const metrics = $derived([
		{
			label: 'Booked this month',
			value: summary ? formatMoney(summary.bookedCents, summary.currency) : UNKNOWN
		},
		{ label: 'Requests waiting', value: summary ? String(summary.requests) : UNKNOWN },
		{ label: 'Upcoming stays', value: summary ? String(summary.upcoming) : UNKNOWN },
		{ label: 'Published', value: `${published} of ${listings.length}` }
	]);

	async function loadBookings() {
		try {
			bookings = await listHostBookings();
		} catch {
			bookings = null;
		}
	}

	async function loadActivity() {
		try {
			activity = await getPayoutActivity();
		} catch {
			activityFailed = true;
		}
	}

	onMount(() => {
		void loadBookings();
		void loadActivity();
	});
</script>

<section class="widget" aria-labelledby="host-widget-title">
	<h2 id="host-widget-title" class="title">Hosting</h2>
	<dl class="metrics">
		{#each metrics as metric (metric.label)}
			<div class="metric">
				<dt class="label">{metric.label}</dt>
				<dd class="value">{metric.value}</dd>
			</div>
		{/each}
	</dl>
	{#if activity?.earnings.length}
		<div class="revenue">
			<div class="revenue-head">
				<p class="figure">
					<span class="label">Revenue, last 12 months</span>
					<span class="value" aria-live="polite">
						{formatMoney(viewCents(sumEarnings(activity.earnings), view), activity.currency)}
					</span>
				</p>
				<Segmented
					options={VIEWS}
					bind:value={picked}
					label="Revenue view"
					mode="radio"
					fullWidth={false}
				/>
			</div>
			{#key view}
				<PayoutLine
					months={viewSeries(activity.earnings, view)}
					currency={activity.currency}
					label={LINE_LABELS[view]}
				/>
			{/key}
		</div>
	{:else if !activity && !activityFailed}
		<div aria-busy="true">
			<Skeleton height="284px" radius="var(--bg-radius-photo)" />
		</div>
	{:else if activityFailed}
		<p class="label" role="status">We could not load your revenue chart.</p>
	{/if}
	<Button href="/hosting" size="md" fullWidth>Open dashboard</Button>
</section>

<style>
	.widget {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 16px;
		border-radius: var(--bg-radius-action-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.title {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: 19px;
		font-weight: 500;
		letter-spacing: -0.01em;
		line-height: 1.2;
	}
	.metrics {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		margin: 0;
	}
	.metric {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 4px;
		min-width: 0;
		padding: 14px 16px;
		border-radius: var(--bg-radius-photo);
		background: var(--bg-sunken);
	}
	.revenue {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.revenue-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.figure {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
	}
	p.label {
		margin: 0;
	}
	.label {
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.3;
	}
	.value {
		margin: 0;
		overflow-wrap: anywhere;
		font-size: 24px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
</style>
