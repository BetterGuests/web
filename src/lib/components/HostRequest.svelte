<script lang="ts">
	import { discountRow, tierName } from '#lib/stays/guestDiscount.ts';
	import { stayLine } from '#lib/stays/quote.ts';
	import Stamp from '#lib/components/Stamp.svelte';
	import type { Snippet } from 'svelte';
	import { formatDay, formatMoney, type BookingDetail } from '#lib/api/bookings.ts';
	import { Avatar, Button } from '#lib/brand/index.ts';
	import GuestRating from '#lib/components/GuestRating.svelte';
	import ReviewSummary from '#lib/components/ReviewSummary.svelte';
	import { MAX_DECLINE_REASON, type Verdict } from '#lib/trips/swipe.ts';
	import type { TripCardModel } from '#lib/trips/tripCard.ts';
	import { formatMoment } from '#lib/trips/trips.ts';
	import type { TripStay } from '#lib/trips/types.ts';

	interface Props {
		booking: BookingDetail;
		model: TripCardModel;
		stay: TripStay | null;
		busy?: Verdict | null;
		messaging?: boolean;
		onapprove: () => void;
		ondeny: (reason: string) => void;
		onmessage: () => void;
		extras?: Snippet;
	}

	let {
		booking,
		model,
		stay,
		busy = null,
		messaging = false,
		onapprove,
		ondeny,
		onmessage,
		extras
	}: Props = $props();

	let denying = $state(false);
	let reason = $state('');

	const written = $derived(reason.trim());
	const approvable = $derived(model.action === 'approve');
	const money = (cents: number) => formatMoney(cents, booking.currency);
	const discount = $derived(discountRow(booking, money));
	const tier = $derived(tierName(booking.guestTier ?? ''));
	const moments = $derived([
		{ label: 'Check-in', day: booking.startsOn, at: stay?.checkInAt },
		{ label: 'Checkout', day: booking.endsOn, at: stay?.checkOutAt }
	]);

	function send(event: SubmitEvent) {
		event.preventDefault();
		if (written && !busy) ondeny(written);
	}

	function focusOnOpen(node: HTMLTextAreaElement) {
		node.focus();
	}
</script>

<article class="request" aria-label="Request from {booking.guestName}">
	<header class="guest">
		<Avatar name={booking.guestName} src={booking.guestAvatarUrl} size="lg" />
		<div class="who">
			<h2>{booking.guestName}</h2>
			{#if booking.guestVerified}
				<span class="verified">
					<Stamp size={18} color="var(--bg-bubble-sent)" />
					Verified guest
				</span>
			{/if}
			{#if tier}<span class="tier">{tier}</span>{/if}
			{#key booking.id}
				<GuestRating bookingId={booking.id} guestName={booking.guestName} />
			{/key}
		</div>
	</header>
	{#key booking.id}
		<ReviewSummary source="guest" id={booking.id} />
	{/key}

	<section class="panel stay" aria-label="Stay">
		<p class="place">
			{booking.listingTitle}{booking.listingPlace ? ` · ${booking.listingPlace}` : ''}
		</p>
		<dl class="dates">
			{#each moments as moment (moment.label)}
				<div>
					<dt>{moment.label}</dt>
					<dd>{formatDay(moment.day)}</dd>
					{#if stay && moment.at}
						<dd class="at">{formatMoment(moment.at, stay.timeZone)}</dd>
					{/if}
				</div>
			{/each}
		</dl>
	</section>

	<dl class="panel money">
		<div>
			<dt>
				{stayLine(
					booking.nightlyPriceCents,
					booking.stayBeforeDiscountCents ?? booking.stayCents,
					booking.nights,
					money
				)}
			</dt>
			<dd>{money(booking.stayBeforeDiscountCents ?? booking.stayCents)}</dd>
		</div>
		{#if discount}
			<div>
				<dt>{discount.label}</dt>
				<dd>{discount.amount}</dd>
			</div>
		{/if}
		{#if booking.cleaningFeeCents > 0}
			<div>
				<dt>Cleaning fee, refunded for chore photos you do not reject</dt>
				<dd>{money(booking.cleaningFeeCents)}</dd>
			</div>
		{/if}
		<div class="total">
			<dt>{model.totalLabel}</dt>
			<dd>{money(booking.totalCents)}</dd>
		</div>
	</dl>

	<div class="decide">
		{#if model.note}<p class="note" role="status">{model.note}</p>{/if}
		{#if denying}
			<form onsubmit={send}>
				<label>
					<span>Why are you denying {booking.guestName}?</span>
					<textarea
						{@attach focusOnOpen}
						bind:value={reason}
						rows="4"
						maxlength={MAX_DECLINE_REASON}
						required></textarea>
				</label>
				<p class="note">{booking.guestName} will see this. Their card hold is released.</p>
				<div class="pair">
					<Button variant="ghost" fullWidth disabled={!!busy} onclick={() => (denying = false)}>
						Back
					</Button>
					<Button
						variant="deny"
						type="submit"
						fullWidth
						loading={busy === 'reject'}
						disabled={!written}>Deny request</Button
					>
				</div>
			</form>
		{:else}
			<div class="pair">
				<Button variant="deny" fullWidth disabled={!!busy} onclick={() => (denying = true)}>
					Deny
				</Button>
				<Button
					variant="approve"
					fullWidth
					loading={busy === 'accept'}
					disabled={!approvable || !!busy}
					onclick={onapprove}>Approve</Button
				>
			</div>
		{/if}
		<Button variant="secondary" fullWidth disabled={messaging} onclick={onmessage}>
			Message {booking.guestName}
		</Button>
		{@render extras?.()}
	</div>
</article>

<style>
	.request {
		display: flex;
		flex-direction: column;
		gap: 24px;
		width: 100%;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	h2,
	p,
	dl,
	dd {
		margin: 0;
	}
	.guest {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.who {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		min-width: 0;
	}
	h2 {
		font-size: 22px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.verified {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--bg-bubble-sent);
		font-size: 14px;
		font-weight: 500;
	}
	.tier {
		padding: 2px 8px;
		border-radius: 999px;
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		font-size: 12px;
		font-weight: 500;
	}
	.panel {
		box-sizing: border-box;
		padding: 16px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	.stay,
	.money,
	.decide {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.place {
		color: var(--bg-ink);
		font-size: 16px;
		font-weight: 500;
		text-wrap: pretty;
	}
	.note,
	dt,
	.at {
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	.dates {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
	}
	.dates dd {
		font-size: 17px;
		font-weight: 600;
	}
	.dates .at {
		font-size: 13px;
		font-weight: 400;
	}
	.money {
		font-size: 15px;
		font-variant-numeric: tabular-nums;
	}
	.money div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
	}
	.money dd {
		flex: none;
		text-align: right;
		white-space: nowrap;
	}
	.money .total {
		padding-top: 12px;
		border-top: 1px solid var(--bg-hairline);
		font-weight: 600;
	}
	.money .total dt {
		color: var(--bg-ink);
		font-size: inherit;
	}
	.pair {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}
	form {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 8px;
		font-size: 15px;
		font-weight: 500;
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 14px 16px;
		border: 0;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: 400 16px/1.4 var(--bg-sans);
		resize: vertical;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
</style>
