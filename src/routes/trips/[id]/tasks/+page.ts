import { failureOf } from '#lib/api/api.ts';
import { getBookingReviews } from '#lib/api/reviews.ts';
import { getStay } from '#lib/api/stays.ts';
import { getCashbackTrip } from '#lib/cashback/cashback.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ params, fetch }) => {
	try {
		const [trip, stay, reviews] = await Promise.all([
			getCashbackTrip(params.id, { fetch }),
			getStay(params.id, { fetch }).catch(() => null),
			getBookingReviews(params.id).catch(() => null)
		]);
		return { id: params.id, trip, stay, reviewed: !!reviews?.mine, error: null };
	} catch (error) {
		return { id: params.id, trip: null, stay: null, reviewed: false, error: failureOf(error) };
	}
};
