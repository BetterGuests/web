import type { BookingDetail } from '#lib/api/bookings.ts';
import { isOpenTrip } from '#lib/trips/trips.ts';

export type ListingTrip = Pick<
	BookingDetail,
	'id' | 'listingId' | 'role' | 'status' | 'startsOn' | 'endsOn'
>;

export interface ListingTripStatus {
	readonly headline: string;
	readonly action: string;
}

export function findListingTrip<T extends ListingTrip>(
	bookings: readonly T[],
	listingId: string,
	today: string
): T | undefined {
	return bookings
		.filter(
			(booking) =>
				booking.role === 'guest' && booking.listingId === listingId && isOpenTrip(booking, today)
		)
		.sort((first, second) => first.startsOn.localeCompare(second.startsOn))[0];
}

export function listingTripStatus(trip: ListingTrip): ListingTripStatus {
	if (trip.status === 'confirmed') {
		return { headline: 'You’re booked', action: 'View check-in details' };
	}
	return { headline: 'Requested', action: 'View request' };
}
