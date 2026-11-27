<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatMoney, formatRange, type BookingDetail } from '#lib/api/bookings.ts';
	import { Button } from '#lib/brand/index.ts';
	import RangeCalendar from '#lib/components/RangeCalendar.svelte';
	import { tripAction } from '#lib/trips/trips.ts';

	let {
		trip,
		messaging,
		onmessage
	}: {
		trip: BookingDetail;
		messaging: boolean;
		onmessage: () => void;
	} = $props();

	const STATUS_LABELS: Partial<Record<BookingDetail['status'], string>> = {
		requested: 'Waiting for the host',
		pending: 'Ready to pay',
		confirmed: 'Confirmed'
	};

	const parseDay = (iso: string) => new Date(`${iso}T00:00:00`);
	const start = $derived(parseDay(trip.startsOn));
	const end = $derived(parseDay(trip.endsOn));
	const action = $derived(tripAction(trip));
</script>

<aside class="trip" aria-label="Your trip">
	<div class="head">
		<span class="status">{STATUS_LABELS[trip.status]}</span>
		<h2 class="serif">Your trip</h2>
		<p>
			{formatRange(trip.startsOn, trip.endsOn)} · {trip.nights} night{trip.nights === 1 ? '' : 's'}
		</p>
	</div>
	{#key trip.id}
		<RangeCalendar {start} {end} locked monthCount={1} />
	{/key}
	<p class="total">
		<span>Total</span>
		<strong>{formatMoney(trip.totalCents, trip.currency)}</strong>
	</p>
	<div class="actions">
		<Button href={resolve(action.path as '/')} variant="accent" fullWidth>{action.label}</Button>
		<Button variant="secondary" fullWidth disabled={messaging} onclick={onmessage}>
			Message your host
		</Button>
	</div>
</aside>

<style>
	.trip {
		display: flex;
		flex-direction: column;
		gap: 18px;
		box-sizing: border-box;
		min-width: 0;
		padding: clamp(20px, 3vw, 28px);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
	}
	.head {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: 28px;
		line-height: 1.1;
	}
	.status {
		padding: 3px 10px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		font-size: 12px;
		font-weight: 500;
	}
	.total {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding-top: 14px;
		border-top: 1px solid var(--bg-hairline);
		font-size: 15px;
	}
	.actions {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
</style>
