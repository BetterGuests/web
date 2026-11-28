<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { SvelteSet } from 'svelte/reactivity';
	import { useClerkContext } from 'svelte-clerk/client';
	import { getBooking, type BookingDetail } from '#lib/api/bookings.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { confirmedBookingId, wasJustCharged } from '#lib/checkout/chargedNotice.ts';
	import { formatCents } from '#lib/checkout/errors.ts';
	import PaymentStatus from '#lib/components/PaymentStatus.svelte';
	import { tripCardPath } from '#lib/trips/trips.ts';

	const ctx = useClerkContext();
	const shown = new SvelteSet<string>();
	let charged = $state<BookingDetail | null>(null);

	const detail = $derived(
		charged
			? `${formatCents(charged.totalCents, charged.currency)} was charged for ${charged.listingTitle}. You are booked.`
			: ''
	);

	async function check(bookingId: string) {
		if (shown.has(bookingId)) return;
		shown.add(bookingId);
		try {
			const booking = await getBooking(bookingId);
			if (wasJustCharged(booking)) charged = booking;
		} catch {
			shown.delete(bookingId);
		}
	}

	$effect(() => {
		if (!ctx.auth.userId) return;
		return subscribeRealtime((frame) => {
			const bookingId = confirmedBookingId(frame);
			if (bookingId) void check(bookingId);
		});
	});

	async function seeStay() {
		const booking = charged;
		if (!booking) return;
		charged = null;
		const path = tripCardPath(booking);
		await goto(resolve(path as '/'));
	}
</script>

<PaymentStatus
	result={charged ? 'charged' : null}
	{detail}
	onprimary={() => {
		void seeStay();
	}}
	onsecondary={() => {
		charged = null;
	}}
/>
