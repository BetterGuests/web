import { failureOf } from '#lib/api/api.ts';
import { getPayoutActivity, getPayoutStatus } from '#lib/cashback/payouts.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ fetch }) => {
	const activity = getPayoutActivity({ fetch }).catch(() => null);
	try {
		return { payouts: await getPayoutStatus({ fetch }), activity, error: null };
	} catch (error) {
		return { payouts: null, activity, error: failureOf(error) };
	}
};
