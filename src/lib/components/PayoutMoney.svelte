<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatDay, formatMoney } from '#lib/api/bookings.ts';
	import PayoutEarnings from '#lib/components/PayoutEarnings.svelte';
	import PayoutSent from '#lib/components/PayoutSent.svelte';
	import { pendingCents, type PayoutActivity } from '#lib/payouts/activity.ts';
	import { arrivalWords, latestFailed, statusLabel, stayWords } from '#lib/payouts/words.ts';

	interface Props {
		activity: PayoutActivity;
		ready: boolean;
	}

	let { activity, ready }: Props = $props();

	const money = (cents: number) => formatMoney(cents, activity.currency);
	const atStripe = $derived([
		{ label: 'Clearing at Stripe', cents: activity.clearingCents },
		{ label: 'Ready for the next bank payout', cents: activity.availableCents },
		{ label: 'On the way to your bank', cents: activity.onTheWayCents }
	]);
	const waiting = $derived([
		{ label: 'Stays not yet sent to Stripe', cents: activity.staysCents },
		...(activity.hasAccount ? atStripe : [])
	]);
	const anythingSent = $derived(activity.months.some((month) => month.sentCents !== 0));
</script>

{#if latestFailed(activity.recent)}
	<p class="failed" role="alert">
		Your last bank payout failed. Check your bank account in Stripe with “Update payout details”.
	</p>
{/if}

<section class="card" aria-labelledby="pending-title">
	<h2 id="pending-title">Pending</h2>
	<p class="total">{money(pendingCents(activity))}</p>
	<p class="note">Money that has not reached your bank yet.</p>
	<dl>
		{#each waiting as part (part.label)}
			<div class="part">
				<dt>{part.label}</dt>
				<dd>{money(part.cents)}</dd>
			</div>
		{/each}
	</dl>
	{#if activity.stays.length}
		<h3>Stays waiting</h3>
		<ul>
			{#each activity.stays as stay (stay.bookingId)}
				<li>
					<span class="when">
						<a href={resolve('/hosting/reservations/[bookingId]', { bookingId: stay.bookingId })}
							>{stay.listingTitle}</a
						>
						<span>Checkout {formatDay(stay.endsOn)}</span>
						<span>{stayWords(stay, ready, formatDay(stay.reviewEndsOn))}</span>
					</span>
					<span class="amount">{money(stay.payoutCents)}</span>
				</li>
			{/each}
		</ul>
		<p class="note">Stay amounts are estimates. They can change while photos are reviewed.</p>
	{/if}
</section>

{#if activity.earnings.length}
	<section class="card" aria-labelledby="revenue-title">
		<h2 id="revenue-title">Revenue</h2>
		<PayoutEarnings months={activity.earnings} currency={activity.currency} />
	</section>
{/if}

{#if activity.hasAccount}
	<section class="card" aria-labelledby="sent-title">
		<h2 id="sent-title">Sent to your bank</h2>
		<p class="figure">{money(activity.sentCents)} <span>in the last 12 months</span></p>
		{#if anythingSent}
			<PayoutSent months={activity.months} currency={activity.currency} />
		{:else}
			<p class="note">Your line starts with the first payout that reaches your bank.</p>
		{/if}
	</section>
{/if}

{#if activity.recent.length}
	<section class="card" aria-labelledby="recent-title">
		<h2 id="recent-title">Recent bank payouts</h2>
		<ul>
			{#each activity.recent as payout (payout.id)}
				<li>
					<span class="when">
						<strong class:bad={payout.status === 'failed'}>{statusLabel(payout.status)}</strong>
						<span>{arrivalWords(payout, formatDay(payout.arrivesOn))}</span>
					</span>
					<span class="amount">{money(payout.amountCents)}</span>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
		padding: var(--bg-space-card);
		border-radius: var(--bg-radius-photo);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	h2 {
		margin: 0;
		font-size: 17px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	p {
		margin: 0;
	}
	h3 {
		margin: 8px 0 0;
		font-size: 15px;
		font-weight: 600;
	}
	a {
		overflow-wrap: anywhere;
		color: inherit;
		font-size: 15px;
		font-weight: 500;
		text-decoration: none;
	}
	a:hover {
		text-decoration: underline;
	}
	.total {
		font-size: clamp(40px, 8vw, 56px);
		font-weight: 500;
		letter-spacing: -0.04em;
		line-height: 1;
		overflow-wrap: anywhere;
	}
	.figure {
		font-size: 28px;
		font-weight: 500;
		letter-spacing: -0.03em;
	}
	.figure span,
	.note,
	dt,
	.when span {
		color: var(--bg-ink-2);
		font-size: 14px;
		font-weight: 400;
		letter-spacing: 0;
		line-height: 1.45;
	}
	dl {
		margin: 0;
	}
	.part,
	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 10px 0;
		border-top: 1px solid var(--bg-hairline);
	}
	dd {
		margin: 0;
	}
	dd,
	.amount {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.when {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.when strong {
		font-size: 15px;
		font-weight: 500;
	}
	.bad,
	.failed {
		color: var(--bg-error);
	}
	.failed {
		font-size: 15px;
		line-height: 1.45;
	}
</style>
