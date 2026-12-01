import { failureOf } from '#lib/api/api.ts';
import { getBooking } from '#lib/api/bookings.ts';
import { getHostBooking } from '#lib/cashback/cashback.ts';
import { getStayPayout } from '#lib/cashback/payouts.ts';
import type { PageLoad } from './$types';

export const ssr = false;

async function reservation(bookingId: string, fetchImpl: typeof fetch) {
	const options = { fetch: fetchImpl };
	const [found, trip, payout] = await Promise.all([
		getBooking(bookingId, options).then(
			(booking) => ({ booking, error: null }),
			(error: unknown) => ({ booking: null, error: failureOf(error) })
		),
		getHostBooking(bookingId, options).catch(() => null),
		getStayPayout(bookingId, options).catch(() => undefined)
	]);
	return { bookingId, trip, payout, ...found };
}

export const load: PageLoad = ({ params, fetch }) => ({
	bookingId: params.bookingId,
	screen: reservation(params.bookingId, fetch)
});
