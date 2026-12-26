<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { actOnBooking, continueCheckout, type BookingDetail } from '#lib/api/bookings.ts';
	import { openConversation } from '#lib/api/messages.ts';
	import { moveStay } from '#lib/api/stays.ts';
	import { Button } from '#lib/brand/index.ts';
	import ReportButton from '#lib/components/ReportButton.svelte';
	import StayCancellation from '#lib/components/StayCancellation.svelte';
	import TripCard from '#lib/components/TripCard.svelte';
	import TripTimeline from '#lib/components/TripTimeline.svelte';
	import { CHECKED_IN, REQUEST_CANCELLED } from '#lib/trips/notices.ts';
	import { tripCard } from '#lib/trips/tripCard.ts';
	import { useTripDetails } from '#lib/trips/tripDetails.svelte.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Props {
		booking: BookingDetail;
		onrefresh: () => void;
		onchange: (updated: BookingDetail) => void;
		onrebook: () => void;
		compact?: boolean;
		flat?: boolean;
	}

	let { booking, onrefresh, onchange, onrebook, compact = false, flat = false }: Props = $props();

	const details = useTripDetails(
		() => booking,
		() => {
			onrefresh();
		}
	);

	let busy = $state(false);
	let messaging = $state(false);

	const model = $derived(
		tripCard({ booking, stay: details.stay, reviews: details.reviews, now: details.now })
	);
	const phase = $derived(details.stay?.phase);
	const open = $derived(booking.status === 'requested' || booking.status === 'awaiting_payment');

	async function checkIn() {
		if (busy) return;
		busy = true;
		try {
			details.stay = await moveStay(booking.id, 'check-in');
			showToast(CHECKED_IN, { tone: 'info' });
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busy = false;
			void details.reload();
		}
	}

	async function pay() {
		if (busy) return;
		busy = true;
		try {
			window.location.assign(await continueCheckout(booking.id));
		} catch (error) {
			busy = false;
			showToast(toastMessage(error));
			onrefresh();
		}
	}

	async function withdraw() {
		if (busy) return;
		busy = true;
		try {
			onchange(await actOnBooking(booking.id, 'cancel'));
			showToast(REQUEST_CANCELLED, { tone: 'info' });
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busy = false;
		}
	}

	async function message() {
		if (messaging) return;
		messaging = true;
		try {
			const conversation = await openConversation({ bookingId: booking.id });
			await goto(resolve('/messages/[conversationId]', { conversationId: conversation.id }));
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			messaging = false;
		}
	}
	const showTimeline = $derived(
		details.stay !== null &&
			details.stay.phase !== 'awaiting_confirmation' &&
			details.stay.phase !== 'cancelled'
	);
</script>

<svelte:window
	onpageshow={(event: PageTransitionEvent) => {
		if (event.persisted) busy = false;
	}}
/>

{#if showTimeline && details.stay}<TripTimeline stay={details.stay} {flat} />{/if}

<TripCard
	{booking}
	{compact}
	{flat}
	{model}
	stay={details.stay}
	{busy}
	{messaging}
	{onrebook}
	onpay={pay}
	oncheckin={checkIn}
	onwithdraw={withdraw}
	onmessage={message}
>
	{#snippet extras()}
		{#if details.failed}
			<Button size="md" variant="secondary" fullWidth onclick={details.reload}>
				Load check-in details again
			</Button>
		{/if}
		{#if !open}
			{#key booking.id}
				<StayCancellation
					bookingId={booking.id}
					phase={phase ?? 'upcoming'}
					timeZone={details.stay?.timeZone ?? ''}
					onchanged={onrefresh}
				/>
			{/key}
		{/if}
		{#key booking.id}
			<ReportButton
				target="host"
				label="Report your host"
				name="your host"
				context={{ bookingId: booking.id }}
			/>
		{/key}
	{/snippet}
</TripCard>
