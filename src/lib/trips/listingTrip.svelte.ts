import { useClerkContext } from 'svelte-clerk/client';
import { listMyBookings, type BookingDetail } from '#lib/api/bookings.ts';
import { findListingTrip } from '#lib/trips/listingTrip.ts';

export function useListingTrip(
	listingId: () => string,
	today: () => string
): { readonly trip: BookingDetail | undefined } {
	const clerk = useClerkContext();
	let found = $state.raw<{ key: string; trip: BookingDetail | undefined }>();
	const key = $derived(`${clerk.auth.userId ?? ''}:${listingId()}`);

	$effect(() => {
		const [asked, id] = [key, listingId()];
		if (!clerk.auth.userId) return;
		let stale = false;
		listMyBookings()
			.then((bookings) => {
				if (!stale) found = { key: asked, trip: findListingTrip(bookings, id, today()) };
			})
			.catch((error: unknown) => {
				console.warn('Could not check your trips for this listing', error);
			});
		return () => {
			stale = true;
		};
	});

	return {
		get trip() {
			return found?.key === key ? found.trip : undefined;
		}
	};
}
