import { redirect } from '@sveltejs/kit';
import { failureOf } from '#lib/api/api.ts';
import { getBookingReviews } from '#lib/api/reviews.ts';
import { getStay } from '#lib/api/stays.ts';
import { getCashbackTrip } from '#lib/cashback/cashback.ts';
import { showsCheckout } from '#lib/trips/pageAccess.ts';
import type { PageLoad } from './$types';

export const ssr = false;

async function read(id: string, fetch: typeof globalThis.fetch) {
	try {
		const [stay, cashback] = await Promise.all([
			getStay(id, { fetch }),
			getCashbackTrip(id, { fetch }).catch(() => null)
		]);
		return { id, stay, cashback, error: null };
	} catch (error) {
		return { id, stay: null, cashback: null, error: failureOf(error) };
	}
}

export const load: PageLoad = async ({ params, fetch }) => {
	const found = await read(params.id, fetch);
	if (!found.stay) return found;
	const reviews =
		found.stay.phase === 'completed' ? await getBookingReviews(params.id).catch(() => null) : null;
	if (!showsCheckout(found.stay, reviews)) {
		redirect(307, `/trips/${encodeURIComponent(params.id)}`);
	}
	return found;
};
