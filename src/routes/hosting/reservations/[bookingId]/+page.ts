import { redirect } from '@sveltejs/kit';
import { failureOf } from '#lib/api/api.ts';
import { getBooking } from '#lib/api/bookings.ts';
import { getHostBooking } from '#lib/cashback/cashback.ts';
import { getStayPayout } from '#lib/cashback/payouts.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ params, fetch }) => {
	const { bookingId } = params;
	const [found, trip, payout] = await Promise.all([
		getBooking(bookingId, { fetch }).then(
			(booking) => ({ booking, error: null }),
			(error: unknown) => ({ booking: null, error: failureOf(error) })
		),
		getHostBooking(bookingId, { fetch }).catch(() => null),
		getStayPayout(bookingId, { fetch }).catch(() => undefined)
	]);
	if (found.booking?.role === 'guest') redirect(307, `/trips/${encodeURIComponent(bookingId)}`);
	return { bookingId, trip, payout, ...found };
};
