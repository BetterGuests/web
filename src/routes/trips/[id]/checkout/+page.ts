import { failureOf } from '#lib/api/api.ts';
import { getStay } from '#lib/api/stays.ts';
import { getCashbackTrip } from '#lib/cashback/cashback.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ params, fetch }) => {
	try {
		const [stay, cashback] = await Promise.all([
			getStay(params.id, { fetch }),
			getCashbackTrip(params.id, { fetch }).catch(() => null)
		]);
		return { id: params.id, stay, cashback, error: null };
	} catch (error) {
		return { id: params.id, stay: null, cashback: null, error: failureOf(error) };
	}
};
