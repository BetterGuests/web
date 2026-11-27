<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { actOnBooking, formatDay, formatMoney, type BookingDetail } from '#lib/api/bookings.ts';
	import { Button, Row } from '#lib/brand/index.ts';
	import { tripReceipt } from '#lib/trips/receipt.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	let {
		trip,
		messaging,
		onmessage,
		onchange
	}: {
		trip: BookingDetail;
		messaging: boolean;
		onmessage: () => void;
		onchange: (updated: BookingDetail) => void;
	} = $props();

	const receipt = $derived(tripReceipt(trip));
	const nightsLabel = $derived(`${trip.nights} night${trip.nights === 1 ? '' : 's'}`);

	let confirmingCancel = $state(false);
	let cancelling = $state(false);

	async function cancel() {
		if (cancelling) return;
		cancelling = true;
		try {
			onchange(await actOnBooking(trip.id, 'cancel'));
			confirmingCancel = false;
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			cancelling = false;
		}
	}

	function rebook() {
		return goto(resolve('/stays/[id]', { id: trip.listingId }), { replace: true });
	}
</script>

<aside class="trip" aria-label="Your receipt">
	<div class="head" role="status">
		<span class="status">{receipt.status}</span>
		<h2 class="serif">{receipt.heading}</h2>
		{#if receipt.note}<p class="note">{receipt.note}</p>{/if}
	</div>
	<div class="receipt">
		<Row label="Check-in" value={formatDay(trip.startsOn)} divider={false} />
		<Row label="Checkout" value={formatDay(trip.endsOn)} />
		<Row
			label="{formatMoney(trip.nightlyPriceCents, trip.currency)} × {nightsLabel}"
			value={formatMoney(trip.nightlyPriceCents * trip.nights, trip.currency)}
		/>
		<Row
			label={receipt.totalLabel}
			value={formatMoney(trip.totalCents, trip.currency)}
			tone="serif"
		/>
	</div>
	<div class="actions">
		{#if receipt.next === 'pay'}
			<Button
				href={resolve('/book/[bookingId]/pay', { bookingId: trip.id })}
				variant="accent"
				fullWidth
			>
				Finish payment
			</Button>
		{:else if receipt.next === 'manage'}
			<Button href={resolve('/trips/[id]', { id: trip.id })} variant="accent" fullWidth>
				Manage trip
			</Button>
		{:else if receipt.next === 'trips'}
			<Button href={resolve('/trips')} variant="accent" fullWidth>Go to my trips</Button>
		{:else if receipt.next === 'rebook'}
			<Button variant="accent" fullWidth onclick={rebook}>Try other dates</Button>
		{/if}
		<Button variant="secondary" fullWidth disabled={messaging} onclick={onmessage}>
			Message {trip.hostName}
		</Button>
		{#if receipt.next === 'rebook'}
			<Button variant="link" fullWidth href={resolve('/trips')}>Go to my trips</Button>
		{/if}
		{#if receipt.canCancelRequest}
			{#if confirmingCancel}
				<p class="note">Cancel this request? Your dates will be released.</p>
				<Button variant="danger" fullWidth loading={cancelling} onclick={cancel}>
					Yes, cancel request
				</Button>
				<Button variant="ghost" fullWidth onclick={() => (confirmingCancel = false)}>
					Keep waiting
				</Button>
			{:else}
				<Button variant="danger" fullWidth onclick={() => (confirmingCancel = true)}>
					Cancel request
				</Button>
			{/if}
		{/if}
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
	.note {
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.5;
	}
	.status {
		padding: 3px 10px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		font-size: 12px;
		font-weight: 500;
	}
	.receipt {
		border-top: 1px solid var(--bg-hairline);
	}
	.actions {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
</style>
