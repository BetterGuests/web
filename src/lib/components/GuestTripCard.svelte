<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { actOnBooking, type BookingDetail } from '#lib/api/bookings.ts';
	import { openConversation } from '#lib/api/messages.ts';
	import { moveStay } from '#lib/api/stays.ts';
	import { Button } from '#lib/brand/index.ts';
	import { getCashbackTrip } from '#lib/cashback/cashback.ts';
	import { formatMoney } from '#lib/cashback/bundles.ts';
	import { photoAccess, photoButton } from '#lib/cashback/photoAccess.ts';
	import type { CashbackTrip } from '#lib/cashback/types.ts';
	import ReportButton from '#lib/components/ReportButton.svelte';
	import StayCancellation from '#lib/components/StayCancellation.svelte';
	import TripCard from '#lib/components/TripCard.svelte';
	import TripPayment from '#lib/components/TripPayment.svelte';
	import { CHECKED_IN, REQUEST_CANCELLED } from '#lib/trips/notices.ts';
	import { tripCard } from '#lib/trips/tripCard.ts';
	import { useTripDetails } from '#lib/trips/tripDetails.svelte.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Props {
		booking: BookingDetail;
		onrefresh: () => void;
		onchange: (updated: BookingDetail) => void;
		onrebook: () => void;
	}

	let { booking, onrefresh, onchange, onrebook }: Props = $props();

	const details = useTripDetails(
		() => booking,
		() => {
			onrefresh();
		}
	);

	let busy = $state(false);
	let messaging = $state(false);
	let maxBack = $state(0);
	let cashbackTrip = $state<CashbackTrip | null>(null);

	const model = $derived(
		tripCard({ booking, stay: details.stay, reviews: details.reviews, now: details.now })
	);
	const phase = $derived(details.stay?.phase);
	const earning = $derived(phase === 'check_in_open' || phase === 'checked_in');
	const stayed = $derived(earning || phase === 'checked_out' || phase === 'completed');
	// The server decides when photos open (after checkout, in the listing's time
	// zone). Before then there is no photo button at all.
	const photos = $derived(photoButton(photoAccess(cashbackTrip, phase)));
	const open = $derived(booking.status === 'requested' || booking.status === 'pending');
	const photosHref = $derived(`${resolve('/trips/[id]/checkout', { id: booking.id })}?from=photos`);

	async function loadCashback(bookingId: string) {
		const trip = await getCashbackTrip(bookingId).catch(() => null);
		cashbackTrip = trip;
		const access = photoAccess(trip, phase);
		if (
			!trip ||
			!access ||
			(access.state === 'not_eligible' && access.reason !== 'verification_required')
		)
			return;
		const total = trip.bundles.reduce((sum, bundle) => sum + bundle.amount, 0);
		maxBack = Math.min(total, trip.cap);
	}

	$effect(() => {
		if (stayed) void loadCashback(booking.id);
	});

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
</script>

<TripCard
	{booking}
	{model}
	stay={details.stay}
	{busy}
	{messaging}
	{onrebook}
	oncheckin={checkIn}
	onwithdraw={withdraw}
	onmessage={message}
>
	{#snippet pay()}
		{#key booking.id}
			<TripPayment
				bookingId={booking.id}
				totalCents={booking.totalCents}
				currency={booking.currency}
				onpaid={onrefresh}
			/>
		{/key}
	{/snippet}
	{#snippet extras()}
		{#if details.failed}
			<Button size="md" variant="secondary" fullWidth onclick={details.reload}>
				Load check-in details again
			</Button>
		{/if}
		{#if photos === 'send'}
			<Button size="md" variant="secondary" fullWidth href={photosHref}>Cash back photos</Button>
		{:else if photos === 'status'}
			<Button size="md" variant="link" href={photosHref}>Cash back status</Button>
		{:else if earning && maxBack}
			<Button size="md" variant="link" href={photosHref}>
				Up to {formatMoney(maxBack)} back after you check out
			</Button>
		{:else if open && !booking.guestVerified}
			<Button size="md" variant="link" href={resolve('/verify')}
				>Verify your ID to earn money back</Button
			>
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
