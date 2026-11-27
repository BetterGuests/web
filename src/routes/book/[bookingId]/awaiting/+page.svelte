<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { actOnBooking, getBooking, type BookingDetail } from '#lib/api/bookings.ts';
	import { Button } from '#lib/brand/index.ts';
	import Shell from '../../Shell.svelte';
	import { bookingStep } from '#lib/checkout/bookingStep.ts';
	import { PENDING_BOOKING_KEY, redirectOutcome } from '#lib/checkout/redirectReturn.ts';
	import { trackConversion } from '#lib/analytics/conversions.ts';
	import { describeApiError } from '#lib/checkout/errors.ts';
	import type { ErrorMessage } from '#lib/checkout/types.ts';

	const bookingId = $derived(page.params.bookingId ?? '');

	let booking = $state<BookingDetail | null>(null);
	let problem = $state<ErrorMessage | null>(null);
	let failure = $state<unknown>(null);
	let paymentFailed = $state(false);

	const showPaymentFailure = $derived(paymentFailed && booking?.status === 'cancelled');

	async function openStay(latest: BookingDetail) {
		const stayPage = resolve('/stays/[id]', { id: latest.listingId });
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(`${stayPage}?trip=${encodeURIComponent(bookingId)}`, { replace: true });
	}

	async function refresh() {
		try {
			const latest = await getBooking(bookingId);
			booking = latest;
			problem = null;
			if (bookingStep(latest) === 'pay') {
				await goto(resolve('/book/[bookingId]/pay', { bookingId }), { replace: true });
			} else if (latest.status === 'confirmed' || latest.status === 'completed') {
				await goto(resolve('/book/[bookingId]/done', { bookingId }), { replace: true });
			} else if (!showPaymentFailure) {
				await openStay(latest);
			}
		} catch (error) {
			failure = error;
			problem = describeApiError(error);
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
	});
</script>

<svelte:head>
	<title>{showPaymentFailure ? 'Request cancelled' : 'Your request'} · BetterGuests</title>
</svelte:head>

<Shell backHref="/trips">
	{#if !booking && problem}
		<ProblemScreen error={failure} onretry={refresh} />
	{:else if booking && showPaymentFailure}
		<h1 class="serif">Request <em>cancelled.</em></h1>
		<p class="lede" role="status">
			Your payment did not go through and nothing was charged. Your dates are free again.
		</p>
		<Button fullWidth href={`/stays/${booking.listingId}`}>Back to the stay</Button>
		<Button variant="link" fullWidth href="/trips">Go to my trips</Button>
	{:else}
		<h1 class="serif">Checking your <em>request…</em></h1>
		<p class="lede" role="status">This takes a moment.</p>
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
</style>
