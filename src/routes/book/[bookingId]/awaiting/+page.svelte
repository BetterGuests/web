<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import {
		actOnBooking,
		formatMoney,
		formatRange,
		getBooking,
		type BookingDetail
	} from '#lib/api/bookings.ts';
	import { openConversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { Button, Row } from '#lib/brand/index.ts';
	import Shell from '../../Shell.svelte';
	import { bookingStep, isConfirmingPayment } from '#lib/checkout/bookingStep.ts';
	import { PENDING_BOOKING_KEY, redirectOutcome } from '#lib/checkout/redirectReturn.ts';
	import { trackConversion } from '#lib/analytics/conversions.ts';
	import { describeApiError } from '#lib/checkout/errors.ts';
	import type { ErrorMessage } from '#lib/checkout/types.ts';

	const bookingId = $derived(page.params.bookingId ?? '');

	let booking = $state<BookingDetail | null>(null);
	let problem = $state<ErrorMessage | null>(null);
	let confirmingCancel = $state(false);
	let busy = $state(false);

	let failure = $state<unknown>(null);
	let paymentFailed = $state(false);

	async function refresh() {
		try {
			const latest = await getBooking(bookingId);
			booking = latest;
			problem = null;
			if (bookingStep(latest) === 'pay') {
				await goto(resolve('/book/[bookingId]/pay', { bookingId }), { replace: true });
			} else if (latest.status === 'confirmed' || latest.status === 'completed') {
				await goto(resolve('/book/[bookingId]/done', { bookingId }), { replace: true });
			}
		} catch (error) {
			failure = error;
			problem = describeApiError(error);
		}
	}

	async function cancel() {
		if (busy) return;
		busy = true;
		try {
			booking = await actOnBooking(bookingId, 'cancel');
			confirmingCancel = false;
			problem = null;
		} catch (error) {
			problem = describeApiError(error);
		} finally {
			busy = false;
		}
	}

	async function messageHost() {
		if (busy) return;
		busy = true;
		try {
			const conversation = await openConversation({ bookingId });
			await goto(resolve('/messages/[conversationId]', { conversationId: conversation.id }));
		} catch (error) {
			problem = describeApiError(error);
		} finally {
			busy = false;
		}
	}

	async function settleProviderReturn() {
		const outcome = redirectOutcome(
			page.url.searchParams,
			bookingId,
			sessionStorage.getItem(PENDING_BOOKING_KEY)
		);
		if (outcome === 'none') return;
		sessionStorage.removeItem(PENDING_BOOKING_KEY);
		if (outcome === 'secured') {
			trackConversion('booking_requested');
			return;
		}
		paymentFailed = true;
		try {
			await actOnBooking(bookingId, 'cancel');
		} catch (error) {
			problem = describeApiError(error);
		}
	}

	onMount(() => {
		void settleProviderReturn().then(refresh);
		return subscribeRealtime((frame) => {
			if (frame.type === 'ready' || frame.type === 'booking') void refresh();
		});
	});

	const waiting = $derived(booking?.status === 'requested');
	const confirming = $derived(booking ? isConfirmingPayment(booking) : false);
</script>

<svelte:head>
	<title>
		{booking?.status === 'declined'
			? 'Request declined'
			: booking?.status === 'cancelled'
				? 'Request cancelled'
				: confirming
					? 'Confirming your payment'
					: 'Waiting for your host'} · BetterGuests
	</title>
</svelte:head>

<Shell backHref="/trips">
	{#if !booking && !problem}
		<h1 class="serif">Checking your <em>request…</em></h1>
		<p class="lede" role="status">This takes a moment.</p>
	{:else if !booking && problem}
		<ProblemScreen error={failure} onretry={refresh} />
	{:else if booking}
		{#if waiting}
			<h1 class="serif">Waiting for <em>your host.</em></h1>
			<p class="lede" role="status">
				{booking.hostName} has your request and has 12 hours to answer, never past check-in. You will
				not be charged until they approve. This page updates on its own.
			</p>
		{:else if confirming}
			<h1 class="serif">Your host <em>said yes.</em></h1>
			<p class="lede" role="status">
				We are confirming your payment. You do not need to pay again. This page updates on its own.
			</p>
		{:else if booking.status === 'declined'}
			<h1 class="serif">Your host <em>can not host</em> these dates.</h1>
			<p class="lede" role="status">
				Any payment hold is released. Try other dates or another stay.
			</p>
		{:else}
			<h1 class="serif">Request <em>cancelled.</em></h1>
			<p class="lede" role="status">
				{paymentFailed
					? 'Your payment did not go through and nothing was charged. Your dates are free again.'
					: 'Your dates are free again and any payment hold is released.'}
			</p>
		{/if}

		<section class="card rows" aria-label="Your request">
			<Row label="Stay" value={booking.listingTitle} divider={false} />
			{#if booking.listingPlace}<Row label="Where" value={booking.listingPlace} />{/if}
			<Row label="Dates" value={formatRange(booking.startsOn, booking.endsOn)} />
			<Row
				label="{booking.nights} {booking.nights === 1 ? 'night' : 'nights'}"
				value={formatMoney(booking.totalCents, booking.currency)}
				tone="serif"
			/>
		</section>

		{#if problem}
			<p class="error" role="alert">{problem.body}</p>
		{/if}

		{#if waiting}
			<Button fullWidth variant="secondary" loading={busy} onclick={messageHost}>
				Message {booking.hostName}
			</Button>
			{#if confirmingCancel}
				<p class="lede">Cancel this request? Your dates will be released.</p>
				<Button variant="danger" fullWidth loading={busy} onclick={cancel}
					>Yes, cancel request</Button
				>
				<Button
					variant="ghost"
					fullWidth
					onclick={() => {
						confirmingCancel = false;
					}}>Keep waiting</Button
				>
			{:else}
				<Button
					variant="danger"
					fullWidth
					onclick={() => {
						confirmingCancel = true;
					}}>Cancel request</Button
				>
			{/if}
		{:else if confirming}
			<Button fullWidth href="/trips">Go to my trips</Button>
		{:else}
			<Button fullWidth href={`/stays/${booking.listingId}`}>Back to the stay</Button>
			<Button variant="link" fullWidth href="/trips">Go to my trips</Button>
		{/if}
	{/if}
</Shell>

<style>
	.serif {
		margin: 4px 0 8px;
		font-family: var(--bg-serif);
		font-size: 36px;
		font-weight: 400;
		line-height: 1;
		letter-spacing: -0.03em;
	}
	em {
		font-style: normal;
	}
	.lede {
		margin: 0 0 12px;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.card {
		margin: 0 0 12px;
		padding: 0 16px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
</style>
