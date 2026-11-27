import { failureOf } from '#lib/api/api.ts';
import { getBookingReviews } from '#lib/api/reviews.ts';
import { getHostBooking } from '#lib/cashback/cashback.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ params, fetch }) => {
	try {
		const [trip, reviews] = await Promise.all([
			getHostBooking(params.bookingId, { fetch }),
			getBookingReviews(params.bookingId).catch(() => null)
		]);
		return { bookingId: params.bookingId, trip, reviews, error: null };
	} catch (error) {
		return { bookingId: params.bookingId, trip: null, reviews: null, error: failureOf(error) };
	}
};
