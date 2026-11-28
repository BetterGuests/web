<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { isSignedIn } from '#lib/api/api.ts';
	import { actOnBooking, getBooking } from '#lib/api/bookings.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { trackConversion } from '#lib/analytics/conversions.ts';
	import { BrandLoader } from '#lib/brand/index.ts';
	import { PENDING_BOOKING_KEY, redirectOutcome } from '#lib/checkout/redirectReturn.ts';
	import PageShell from '#lib/components/PageShell.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { PAYMENT_FAILED } from '#lib/trips/notices.ts';
	import { tripCardPath } from '#lib/trips/trips.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	const bookingId = $derived(page.params.bookingId ?? '');

	let failure = $state<unknown>(null);

	async function settleProviderReturn() {
		const outcome = redirectOutcome(
			page.url.searchParams,
			bookingId,
			sessionStorage.getItem(PENDING_BOOKING_KEY)
		);
		if (outcome === 'none') return outcome;
		sessionStorage.removeItem(PENDING_BOOKING_KEY);
		if (outcome === 'secured') trackConversion('booking_requested');
		else await actOnBooking(bookingId, 'cancel');
		return outcome;
	}

	async function open() {
		failure = null;
		try {
			if (!(await isSignedIn()) && !(await requestSignIn())) {
				await goto(resolve('/trips'), { replace: true });
				return;
			}
			const outcome = await settleProviderReturn();
			const booking = await getBooking(bookingId);
			if (booking.role === 'host') {
				await goto(resolve('/hosting/reservations/[bookingId]', { bookingId }), {
					replace: true
				});
				return;
			}
			if (outcome === 'abandoned' || page.url.searchParams.get('redirect_status') === 'failed') {
				showToast(PAYMENT_FAILED);
			}
			const target =
				outcome === 'abandoned'
					? `/stays/${booking.listingId}`
					: tripCardPath({ id: bookingId, listingId: booking.listingId });
			await goto(resolve(target as '/'), { replace: true });
		} catch (error) {
			failure = error;
		}
	}

	onMount(() => {
		void open();
	});
</script>

<PageShell title="Your trip" narrow>
	{#if failure}
		<ProblemScreen error={failure} onretry={open} backHref="/trips" />
	{:else}
		<BrandLoader />
	{/if}
</PageShell>
