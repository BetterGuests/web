<script lang="ts">
	import { formatRange, type BookingDetail } from '#lib/api/bookings.ts';
	import { Button } from '#lib/brand/index.ts';
	import Modal from '#lib/components/Modal.svelte';
	import { formatCents } from '#lib/checkout/errors.ts';
	import { cancelChoice } from '#lib/checkout/otherTrip.ts';
	import type { CancellationOptions } from '#lib/trips/types.ts';

	interface Props {
		open: boolean;
		trip: BookingDetail;
		paid: CancellationOptions | null;
		busy?: boolean;
		error?: string;
		oncancel: () => void;
		onkeep: () => void;
	}

	let {
		open = $bindable(false),
		trip,
		paid,
		busy = false,
		error = '',
		oncancel,
		onkeep
	}: Props = $props();

	const choice = $derived(
		cancelChoice(paid, (cents) => formatCents(cents, paid?.currency ?? trip.currency))
	);
</script>

<Modal bind:open narrow small title="You already have a trip" onclose={onkeep}>
	<div class="other">
		<img src="/icons/leather-suitcase.png" alt="" width="120" height="120" draggable="false" />
		<p class="place">{trip.listingTitle}</p>
		<p>{formatRange(trip.startsOn, trip.endsOn)}</p>
		<p>You can hold one trip at a time. Cancel this one to book the new dates?</p>
		<p>{choice.outcome}</p>
		{#if error}<p class="error" role="alert">{error}</p>{/if}
		{#if choice.canCancel}
			<Button variant="danger" fullWidth loading={busy} onclick={oncancel}>
				Cancel that trip and continue
			</Button>
		{/if}
		<Button
			variant="secondary"
			fullWidth
			disabled={busy}
			onclick={() => {
				open = false;
			}}>Keep that trip</Button
		>
	</div>
</Modal>

<style>
	.other {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		text-align: center;
		font-family: var(--bg-sans);
	}
	.other img {
		width: 120px;
		height: 120px;
		object-fit: contain;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
		text-wrap: balance;
	}
	.place {
		color: var(--bg-ink);
		font-size: 18px;
		font-weight: 600;
	}
	.error {
		color: var(--bg-error);
	}
</style>
