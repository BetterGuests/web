import { failureOf } from '#lib/api/api.ts';
import { getBooking } from '#lib/api/bookings.ts';

export async function loadReservationScreen(bookingId: string, fetchImpl?: typeof fetch) {
	const options = fetchImpl ? { fetch: fetchImpl } : {};
	const found = await getBooking(bookingId, options).then(
		(booking) => ({ booking, error: null }),
		(error: unknown) => ({ booking: null, error: failureOf(error) })
	);
	return { bookingId, ...found };
}

export interface ReservationData {
	bookingId: string;
	screen: ReturnType<typeof loadReservationScreen>;
}
