import { failureOf } from '#lib/api/api.ts';
import { getCashbackTrip } from '#lib/cashback/cashback.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ params, fetch }) => {
	try {
		return { id: params.id, trip: await getCashbackTrip(params.id, { fetch }), error: null };
	} catch (error) {
		return { id: params.id, trip: null, error: failureOf(error) };
	}
};
