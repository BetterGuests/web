import { redirect } from '@sveltejs/kit';
import { failureOf } from '#lib/api/api.ts';
import { getBookingReviews } from '#lib/api/reviews.ts';
import { getStay } from '#lib/api/stays.ts';
import { getCashbackTrip } from '#lib/cashback/cashback.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ params, fetch }) => {
	const [cashback, stay, reviews] = await Promise.all([
		getCashbackTrip(params.id, { fetch }).then(
			(trip) => ({ trip, error: null }),
			(error: unknown) => ({ trip: null, error: failureOf(error) })
		),
		getStay(params.id, { fetch }).catch(() => null),
		getBookingReviews(params.id).catch(() => null)
	]);
	if (stay?.phase === 'cancelled') redirect(307, `/trips/${encodeURIComponent(params.id)}`);
	return { id: params.id, ...cashback, stay, reviewed: !!reviews?.mine };
};
