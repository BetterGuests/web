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
	import HostRequest from '#lib/components/HostRequest.svelte';
	import StayCancellation from '#lib/components/StayCancellation.svelte';
	import TripCard from '#lib/components/TripCard.svelte';
	import { stayHasStarted } from '#lib/reports/reports.ts';
	import { requestDecidedNotice } from '#lib/trips/notices.ts';
	import { requestRefusal } from '#lib/trips/requestRefusal.ts';
	import type { Verdict } from '#lib/trips/swipe.ts';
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

	let busy = $state<Verdict | null>(null);
	let messaging = $state(false);
	let idLapsed = $state(false);

	const model = $derived(
		tripCard({ booking, stay: details.stay, reviews: details.reviews, now: details.now })
	);
	const open = $derived(booking.status === 'requested' || booking.status === 'pending');
	const upcoming = $derived(booking.status === 'confirmed');

	async function decide(action: Exclude<BookingAction, 'cancel'>, reason?: string) {
		if (busy) return;
		busy = action === 'approve' ? 'accept' : 'reject';
		try {
			onchange(await actOnBooking(booking.id, action, reason));
			showToast(requestDecidedNotice(action, booking.guestName), { tone: 'info' });
		} catch (error) {
			const refused = failureOf(error);
			if (refused.status === ID_REQUIRED) idLapsed = true;
			else showToast(requestRefusal(booking.guestName, refused));
			onrefresh();
		} finally {
			busy = null;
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

{#snippet report()}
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

{#if booking.status === 'requested'}
	<HostRequest
		{booking}
		{model}
		stay={details.stay}
		{busy}
		{messaging}
		onapprove={() => void decide('approve')}
		ondeny={(reason: string) => void decide('decline', reason)}
		onmessage={message}
	>
		{#snippet extras()}
			{#if idLapsed}
				<p role="alert">Verify your ID again to approve bookings.</p>
				<Button fullWidth href={resolve(idCheckPath(page.url.pathname))}>Verify my ID</Button>
			{/if}
			{@render report()}
		{/snippet}
	</HostRequest>
{:else}
	<TripCard {booking} {model} stay={details.stay} {messaging} onmessage={message}>
		{#snippet extras()}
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
			{@render report()}
		{/snippet}
	</TripCard>
{/if}

<style>
	p {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
</style>
