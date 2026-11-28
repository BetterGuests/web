<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import { actOnBooking, type BookingAction, type BookingDetail } from '#lib/api/bookings.ts';
	import { openConversation } from '#lib/api/messages.ts';
	import { idCheckPath } from '#lib/auth/hostGate.ts';
	import { Button } from '#lib/brand/index.ts';
	import ReportButton from '#lib/components/ReportButton.svelte';
	import StayCancellation from '#lib/components/StayCancellation.svelte';
	import TripCard from '#lib/components/TripCard.svelte';
	import { stayHasStarted } from '#lib/reports/reports.ts';
	import { requestDecidedNotice } from '#lib/trips/notices.ts';
	import { tripCard } from '#lib/trips/tripCard.ts';
	import { useTripDetails } from '#lib/trips/tripDetails.svelte.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Props {
		booking: BookingDetail;
		onrefresh: () => void;
		onchange: (updated: BookingDetail) => void;
	}

	let { booking, onrefresh, onchange }: Props = $props();

	const ID_REQUIRED = 403;

	const details = useTripDetails(
		() => booking,
		() => {
			onrefresh();
		}
	);

	let busy = $state(false);
	let messaging = $state(false);
	let idLapsed = $state(false);

	const model = $derived(
		tripCard({ booking, stay: details.stay, reviews: details.reviews, now: details.now })
	);
	const open = $derived(booking.status === 'requested' || booking.status === 'pending');
	const upcoming = $derived(booking.status === 'confirmed');

	async function decide(action: Exclude<BookingAction, 'cancel'>) {
		if (busy) return;
		busy = true;
		try {
			onchange(await actOnBooking(booking.id, action));
			showToast(requestDecidedNotice(action, booking.guestName), { tone: 'info' });
		} catch (error) {
			if (failureOf(error).status === ID_REQUIRED) idLapsed = true;
			else showToast(toastMessage(error));
			onrefresh();
		} finally {
			busy = false;
		}
	}

	async function message() {
		if (messaging) return;
		messaging = true;
		try {
			const conversation = await openConversation({ bookingId: booking.id });
			await goto(
				resolve('/hosting/messages/[conversationId]', { conversationId: conversation.id })
			);
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			messaging = false;
		}
	}
</script>

<TripCard
	{booking}
	{model}
	stay={details.stay}
	{busy}
	{messaging}
	onapprove={() => void decide('approve')}
	onwithdraw={() => void decide('decline')}
	onmessage={message}
>
	{#snippet extras()}
		{#if idLapsed}
			<p role="alert">Verify your ID again to approve bookings.</p>
			<Button fullWidth href={resolve(idCheckPath(page.url.pathname))}>Verify my ID</Button>
		{/if}
		{#if details.failed}
			<Button variant="secondary" fullWidth onclick={details.reload}>
				Load check-in details again
			</Button>
		{/if}
		{#if upcoming}
			<Button
				variant="secondary"
				fullWidth
				href={resolve('/hosting/listings/[listingId]/arrival', { listingId: booking.listingId })}
			>
				Edit check-in details
			</Button>
		{/if}
		{#if !open}
			{#key booking.id}
				<StayCancellation
					bookingId={booking.id}
					phase={details.stay?.phase ?? 'upcoming'}
					timeZone={details.stay?.timeZone ?? ''}
					onchanged={onrefresh}
				/>
			{/key}
		{/if}
		{#key booking.id}
			<ReportButton
				target="guest"
				label="Report your guest"
				name={booking.guestName}
				context={{ bookingId: booking.id }}
				stayStarted={stayHasStarted(booking.status, details.stay?.checkInAt, details.now)}
			/>
		{/key}
	{/snippet}
</TripCard>

<style>
	p {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
</style>
