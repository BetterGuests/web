import { redirect } from '@sveltejs/kit';
import { failureOf } from '#lib/api/api.ts';
import { getBookingReviews } from '#lib/api/reviews.ts';
import { getStay } from '#lib/api/stays.ts';
import { getCashbackTrip } from '#lib/cashback/cashback.ts';
import type { CheckoutEntry } from '#lib/checkout/openingStep.ts';
import { showsCashbackPhotos, showsCheckout } from '#lib/trips/pageAccess.ts';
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

export const load: PageLoad = async ({ params, fetch, url }) => {
	const entry: CheckoutEntry = url.searchParams.get('from') === 'photos' ? 'photos' : 'checkout';
	const found = { ...(await read(params.id, fetch)), entry };
	if (!found.stay) return found;
	const reviews =
		found.stay.phase === 'completed' ? await getBookingReviews(params.id).catch(() => null) : null;
	const allowed =
		entry === 'photos' ? showsCashbackPhotos(found.stay) : showsCheckout(found.stay, reviews);
	if (!allowed) {
		redirect(307, `/trips/${encodeURIComponent(params.id)}`);
	}
	return found;
};
