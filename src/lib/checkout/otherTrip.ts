import type { BookingDetail, BookingStatus } from '#lib/api/bookings.ts';
import type { CancellationOptions } from '#lib/trips/types.ts';

const HOLDING_DATES: readonly BookingStatus[] = ['requested', 'pending', 'confirmed'];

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

export function isPaidTrip(status: BookingStatus): boolean {
	return status === 'confirmed';
}

export interface CancelChoice {
	readonly canCancel: boolean;
	readonly outcome: string;
}

export function cancelChoice(
	paid: CancellationOptions | null,
	money: (cents: number) => string
): CancelChoice {
	if (!paid) {
		return {
			canCancel: true,
			outcome: 'You have not been charged for it. The card hold is released.'
		};
	}
	if (!paid.canCancel) {
		return { canCancel: false, outcome: 'It can no longer be cancelled, so pick other dates.' };
	}
	if (paid.refundCents <= 0) {
		return { canCancel: true, outcome: 'You will not get any money back.' };
	}
	if (paid.refundCents >= paid.amountCents) {
		return { canCancel: true, outcome: `You get all ${money(paid.refundCents)} back.` };
	}
	return {
		canCancel: true,
		outcome: `You get ${money(paid.refundCents)} of ${money(paid.amountCents)} back.`
	};
}
