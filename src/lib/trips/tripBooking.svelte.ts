import { untrack } from 'svelte';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';
import { getBooking, type BookingDetail } from '#lib/api/bookings.ts';
import { loadStay } from '#lib/stays/stays.ts';
import type { Stay } from '#lib/stays/types.ts';

export function useTripBooking(bookingId: () => string) {
	let found = $state.raw<BookingDetail | null>(null);
	let listing = $state.raw<Stay | null | undefined>(undefined);
	let failure = $state<unknown>(null);
	const booking = $derived(found?.id === bookingId() ? found : null);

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
			if (found?.listingId === listingId) listing = null;
		}
	}

	async function open(id: string) {
		failure = null;
		listing = undefined;
		try {
			const next = await getBooking(id);
			if (id !== bookingId()) return;
			if (next.role === 'host') {
				await goto(resolve('/messages'), { replace: true });
				return;
			}
			found = next;
			void showListing(next.listingId);
		} catch (error) {
			if (id === bookingId()) failure = error;
		}
	}

	function refreshQuietly() {
		void getBooking(bookingId())
			.then((next) => {
				if (next.id === bookingId()) found = next;
			})
			.catch((error: unknown) => {
				console.warn('Could not refresh the trip', error);
			});
	}

	function bookAgain() {
		const target = booking && listing ? `/stays/${booking.listingId}` : '/';
		void goto(resolve(target as '/'));
	}

	$effect(() => {
		const id = bookingId();
		untrack(() => void open(id));
	});

	return {
		get booking() {
			return booking;
		},
		get listing() {
			return listing;
		},
		get failure() {
			return failure;
		},
		show: (updated: BookingDetail) => {
			found = updated;
		},
		retry: () => open(bookingId()),
		refreshQuietly,
		bookAgain
	};
}
