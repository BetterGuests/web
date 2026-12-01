<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { createReview, getBookingReviews } from '#lib/api/reviews.ts';
	import { leaveStay } from '#lib/api/stays.ts';
	import { getCashbackTrip, submitTaskPhoto } from '#lib/cashback/cashback.ts';
	import CheckoutJourney from '#lib/components/CheckoutJourney.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import type { CheckoutActions } from '#lib/checkout/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const tripHref = $derived(`/trips/${data.id}`);
	const returnPath = $derived(
		`/trips/${data.id}/checkout${data.entry === 'photos' ? '?from=photos' : ''}`
	);
	const verifyHref = $derived(`/verify?next=${encodeURIComponent(returnPath)}`);

	const actions: CheckoutActions = {
		sendPhoto: async (taskKey, file) => {
			await submitTaskPhoto(data.id, taskKey, file);
		},
		reloadCashback: () => getCashbackTrip(data.id).catch(() => null),
		checkOut: () => leaveStay(data.id, data.stay?.phase),
		loadReviews: () => getBookingReviews(data.id),
		sendReview: (input) => createReview({ bookingId: data.id, ...input })
	};
</script>

<svelte:head>
	<title>Checkout · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if data.stay && (data.entry === 'checkout' || data.cashback)}
	<CheckoutJourney
		entry={data.entry}
		stay={data.stay}
		cashback={data.cashback}
		{actions}
		{tripHref}
		{verifyHref}
	/>
{:else}
	<ProblemScreen error={data.error} onretry={refreshAll} backHref={tripHref} />
{/if}
