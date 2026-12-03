<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { createReview, getBookingReviews } from '#lib/api/reviews.ts';
	import { leaveStay } from '#lib/api/stays.ts';
	import CheckoutJourney from '#lib/components/CheckoutJourney.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import type { CheckoutActions } from '#lib/trips/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const tripHref = $derived(`/trips/${data.id}`);

	const actions: CheckoutActions = {
		checkOut: () => leaveStay(data.id, data.stay?.phase),
		loadReviews: () => getBookingReviews(data.id),
		sendReview: (input) => createReview({ bookingId: data.id, ...input })
	};
</script>

<svelte:head>
	<title>Checkout · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if data.stay}
	<CheckoutJourney stay={data.stay} {actions} {tripHref} />
{:else}
	<ProblemScreen error={data.error} onretry={refreshAll} backHref={tripHref} />
{/if}
