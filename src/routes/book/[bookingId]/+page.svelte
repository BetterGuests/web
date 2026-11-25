<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { isSignedIn } from '#lib/api/api.ts';
	import { getBooking, type BookingDetail } from '#lib/api/bookings.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { Button } from '#lib/brand/index.ts';
	import Shell from '../Shell.svelte';
	import { describeApiError } from '#lib/checkout/errors.ts';
	import type { ErrorMessage } from '#lib/checkout/types.ts';

	const bookingId = $derived(page.params.bookingId ?? '');

	let problem = $state<ErrorMessage | null>(null);

	async function open(booking: BookingDetail) {
		if (booking.role === 'host') {
			await goto(resolve('/hosting/reservations/[bookingId]', { bookingId }), { replace: true });
		} else if (booking.status === 'pending') {
			await goto(resolve('/book/[bookingId]/pay', { bookingId }), { replace: true });
		} else if (booking.status === 'confirmed' || booking.status === 'completed') {
			await goto(resolve('/book/[bookingId]/done', { bookingId }), { replace: true });
		} else {
			await goto(resolve('/book/[bookingId]/awaiting', { bookingId }), { replace: true });
		}
	}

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
		<h1 class="serif">{problem.title}</h1>
		<p class="lede" role="alert">{problem.body}</p>
		{#if problem.canRetry}
			<Button fullWidth onclick={route}>Try again</Button>
		{/if}
		<Button variant="ghost" href="/trips">Go to my trips</Button>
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
