import { failureOf } from '#lib/api/api.ts';
import { getHostBooking } from '#lib/cashback/cashback.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ params, fetch }) => {
	try {
		return {
			bookingId: params.bookingId,
			trip: await getHostBooking(params.bookingId, { fetch }),
			error: null
		};
	} catch (error) {
		return { bookingId: params.bookingId, trip: null, error: failureOf(error) };
	}
};
