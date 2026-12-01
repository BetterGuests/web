import { failureOf } from '#lib/api/api.ts';
import { getPayoutActivity, getPayoutStatus } from '#lib/cashback/payouts.ts';
import type { PageLoad } from './$types';

export const ssr = false;

async function status(fetchImpl: typeof fetch) {
	try {
		return { payouts: await getPayoutStatus({ fetch: fetchImpl }), error: null };
	} catch (error) {
		return { payouts: null, error: failureOf(error) };
	}
}

export const load: PageLoad = ({ fetch }) => ({
	status: status(fetch),
	activity: getPayoutActivity({ fetch }).catch(() => null)
});
