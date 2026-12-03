<script lang="ts">
	import { formatRange, type BookingDetail } from '#lib/api/bookings.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';

	interface Props {
		open: boolean;
		trip: BookingDetail;
		canCancel: boolean;
		busy?: boolean;
		error?: string;
		oncancel: () => void;
		onkeep: () => void;
	}

	let {
		open = $bindable(false),
		trip,
		canCancel,
		busy = false,
		error = '',
		oncancel,
		onkeep
	}: Props = $props();

	const outcome = $derived(
		canCancel
			? 'Cancel it to request the new dates.'
			: 'It can no longer be cancelled, so pick other dates.'
	);
</script>

<ConfirmDelete
	bind:open
	title="You already have a trip"
	message={`${trip.listingTitle}, ${formatRange(trip.startsOn, trip.endsOn)}.\n${outcome}`}
	confirmLabel="Cancel that trip and continue"
	cancelLabel="Keep that trip"
	busyLabel="Cancelling…"
	hideConfirm={!canCancel}
	{busy}
	{error}
	onconfirm={oncancel}
	onclose={onkeep}
/>
