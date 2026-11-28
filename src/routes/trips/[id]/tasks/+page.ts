import { failureOf } from '#lib/api/api.ts';
import { getStay } from '#lib/api/stays.ts';
import { getCashbackTrip } from '#lib/cashback/cashback.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ params, fetch }) => {
	try {
		const [trip, stay] = await Promise.all([
			getCashbackTrip(params.id, { fetch }),
			getStay(params.id, { fetch }).catch(() => null)
		]);
		return { id: params.id, trip, stay, error: null };
	} catch (error) {
		return { id: params.id, trip: null, stay: null, error: failureOf(error) };
	}
};
