import type { BookingDetail, BookingStatus } from '#lib/api/bookings.ts';

const HOLDING_DATES: readonly BookingStatus[] = ['requested', 'pending', 'confirmed'];

type StayDates = Pick<BookingDetail, 'listingId' | 'status' | 'startsOn' | 'endsOn' | 'role'>;

export function findOverlapping<T extends StayDates>(
	bookings: readonly T[],
	listingId: string,
	start: string,
	end: string
): T | undefined {
	return bookings.find(
		(booking) =>
			booking.role === 'guest' &&
			booking.listingId === listingId &&
			HOLDING_DATES.includes(booking.status) &&
			booking.startsOn < end &&
			start < booking.endsOn
	);
}

export function canStartAgain(status: BookingStatus): boolean {
	return status === 'requested' || status === 'pending';
}
