<script lang="ts">
	import { formatRange, type BookingDetail } from '#lib/api/bookings.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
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

<ConfirmDelete
	bind:open
	title="You already have a trip"
	message={`${trip.listingTitle}, ${formatRange(trip.startsOn, trip.endsOn)}.\nYou can hold one trip at a time. Cancel this one to book the new dates?\n${choice.outcome}`}
	confirmLabel="Cancel that trip and continue"
	cancelLabel="Keep that trip"
	busyLabel="Cancelling…"
	hideConfirm={!choice.canCancel}
	{busy}
	{error}
	onconfirm={oncancel}
	onclose={onkeep}
/>
