import { failureOf } from '#lib/api/api.ts';
import { getPayoutStatus } from '#lib/cashback/payouts.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ fetch }) => {
	try {
		return { payouts: await getPayoutStatus({ fetch }), error: null };
	} catch (error) {
		return { payouts: null, error: failureOf(error) };
	}
};
