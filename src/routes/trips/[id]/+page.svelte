<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import { getBooking, type BookingDetail } from '#lib/api/bookings.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import GuestTripCard from '#lib/components/GuestTripCard.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import TripListingCard from '#lib/components/TripListingCard.svelte';
	import { loadStay } from '#lib/stays/stays.ts';
	import type { Stay } from '#lib/stays/types.ts';

	const bookingId = $derived(page.params.id ?? '');

	let found = $state.raw<BookingDetail | null>(null);
	let listing = $state.raw<Stay | null | undefined>(undefined);
	let failure = $state<unknown>(null);

	const booking = $derived(found?.id === bookingId ? found : null);

	async function showListing(listingId: string) {
		const context = {
			fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, init),
			parent: () => Promise.resolve(page.data as { apiBaseUrl: string })
		};
		try {
			const stay = await loadStay(context, listingId);
			if (found?.listingId === listingId) listing = stay;
		} catch (error) {
			console.warn('Could not load the listing for this trip', error);
		}
	}

	async function open(id: string) {
		failure = null;
		listing = undefined;
		try {
			const next = await getBooking(id);
			if (id !== bookingId) return;
			if (next.role === 'host') {
				await goto(resolve('/hosting/reservations/[bookingId]', { bookingId: id }), {
					replace: true
				});
				return;
			}
			found = next;
			void showListing(next.listingId);
		} catch (error) {
			if (id === bookingId) failure = error;
		}
	}

	function refreshQuietly() {
		void getBooking(bookingId)
			.then((next) => {
				if (next.id === bookingId) found = next;
			})
			.catch((error: unknown) => {
				console.warn('Could not refresh the trip', error);
			});
	}

	function show(updated: BookingDetail) {
		found = updated;
	}

	function bookAgain() {
		const target = booking && listing ? `/stays/${booking.listingId}` : '/';
		void goto(resolve(target as '/'));
	}

	$effect(() => {
		const id = bookingId;
		untrack(() => void open(id));
	});
</script>

<PageShell title="Your trip" column="card">
	{#if failure}
		<ProblemScreen error={failure} onretry={() => open(bookingId)} backHref="/trips" />
	{:else if booking}
		<TripListingCard {booking} {listing} />
		{#key booking.id}
			<GuestTripCard {booking} onrefresh={refreshQuietly} onchange={show} onrebook={bookAgain} />
		{/key}
	{:else}
		<div class="bg-state-fill" aria-busy="true">
			<Skeleton height="420px" radius="var(--bg-radius-card)" />
		</div>
	{/if}
</PageShell>
