<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getBooking, type BookingDetail } from '#lib/api/bookings.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import GuestTripCard from '#lib/components/GuestTripCard.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { loadStay } from '#lib/stays/stays.ts';
	import { tripCardPath } from '#lib/trips/trips.ts';

	const bookingId = $derived(page.params.id ?? '');

	let booking = $state.raw<BookingDetail | null>(null);
	let failure = $state<unknown>(null);

	async function listingIsShown(listingId: string) {
		const context = {
			fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, init),
			parent: () => Promise.resolve(page.data as { apiBaseUrl: string })
		};
		return (await loadStay(context, listingId).catch(() => null)) !== null;
	}

	async function open() {
		failure = null;
		try {
			const found = await getBooking(bookingId);
			if (found.role === 'host') {
				await goto(resolve('/hosting/reservations/[bookingId]', { bookingId }), { replace: true });
			} else if (await listingIsShown(found.listingId)) {
				await goto(resolve(tripCardPath(found) as '/'), { replace: true });
			} else {
				booking = found;
			}
		} catch (error) {
			failure = error;
		}
	}

	function refreshQuietly() {
		void getBooking(bookingId)
			.then((found) => (booking = found))
			.catch((error: unknown) => {
				console.warn('Could not refresh the trip', error);
			});
	}

	function show(updated: BookingDetail) {
		booking = updated;
	}

	function findStay() {
		void goto(resolve('/'));
	}

	onMount(() => {
		void open();
	});
</script>

<PageShell title="Your trip" heading={booking?.listingTitle ?? 'Your trip'} column="card">
	{#if failure}
		<ProblemScreen error={failure} onretry={open} backHref="/trips" />
	{:else if booking}
		<GuestTripCard {booking} onrefresh={refreshQuietly} onchange={show} onrebook={findStay} />
	{:else}
		<div class="bg-state-fill" aria-busy="true"><Skeleton height="420px" radius="22px" /></div>
	{/if}
</PageShell>
