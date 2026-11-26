<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { isSignedIn } from '#lib/api/api.ts';
	import { getBooking, type BookingDetail } from '#lib/api/bookings.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import Shell from '../Shell.svelte';
	import { bookingStep } from '#lib/checkout/bookingStep.ts';
	import { describeApiError } from '#lib/checkout/errors.ts';
	import type { ErrorMessage } from '#lib/checkout/types.ts';

	const bookingId = $derived(page.params.bookingId ?? '');

	let problem = $state<ErrorMessage | null>(null);

	async function open(booking: BookingDetail) {
		const step = bookingStep(booking);
		if (step === 'reservation') {
			await goto(resolve('/hosting/reservations/[bookingId]', { bookingId }), { replace: true });
		} else if (step === 'pay') {
			await goto(resolve('/book/[bookingId]/pay', { bookingId }), { replace: true });
		} else if (step === 'trip') {
			await goto(resolve('/trips/[id]', { id: bookingId }), { replace: true });
		} else {
			await goto(resolve('/book/[bookingId]/awaiting', { bookingId }), { replace: true });
		}
	}

	let failure = $state<unknown>(null);

	async function route() {
		problem = null;
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			problem = {
				title: 'Please sign in.',
				body: 'You need to sign in to see this booking.',
				canRetry: true
			};
			return;
		}
		try {
			await open(await getBooking(bookingId));
		} catch (error) {
			failure = error;
			problem = describeApiError(error);
		}
	}

	onMount(() => {
		void route();
	});
</script>

<svelte:head>
	<title>Your booking · BetterGuests</title>
</svelte:head>

<Shell backHref="/trips">
	{#if problem}
		<ProblemScreen error={failure} onretry={route} />
	{:else}
		<h1 class="serif">Opening your <em>booking…</em></h1>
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
