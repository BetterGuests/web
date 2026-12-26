import type { BookingDetail } from '#lib/api/bookings.ts';
import { isOpenTrip } from '#lib/trips/trips.ts';

export type ListingTrip = Pick<
	BookingDetail,
	'id' | 'listingId' | 'role' | 'status' | 'startsOn' | 'endsOn' | 'payment'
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
	if (trip.status === 'confirmed' && trip.payment === 'charging') {
		return { headline: 'Payment pending', action: 'View trip' };
	}
	if (trip.status === 'confirmed') {
		return { headline: 'You’re booked', action: 'View check-in details' };
	}
	if (trip.status === 'awaiting_payment') {
		return { headline: 'Finish paying', action: 'Continue' };
	}
	return { headline: 'Requested', action: 'View request' };
}
