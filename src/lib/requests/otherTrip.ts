import type { BookingDetail, BookingStatus } from '#lib/api/bookings.ts';

const HOLDING_DATES: readonly BookingStatus[] = ['awaiting_payment', 'requested', 'confirmed'];

type TripDates = Pick<BookingDetail, 'status' | 'startsOn' | 'endsOn' | 'role'>;

export function findOverlapping<T extends TripDates>(
	bookings: readonly T[],
	start: string,
	end: string
): T | undefined {
	return bookings.find(
		(booking) =>
			booking.role === 'guest' &&
			HOLDING_DATES.includes(booking.status) &&
			booking.startsOn < end &&
			start < booking.endsOn
	);
}

export function findSameStay<T extends TripDates & Pick<BookingDetail, 'listingId'>>(
	bookings: readonly T[],
	listingId: string,
	start: string,
	end: string
): T | undefined {
	const asked = bookings.filter(
		(booking) =>
			booking.listingId === listingId && booking.startsOn === start && booking.endsOn === end
	);
	return findOverlapping(asked, start, end);
}

export function isConfirmedTrip(status: BookingStatus): boolean {
	return status === 'confirmed';
}
