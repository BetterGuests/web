import { error, redirect } from '@sveltejs/kit';
import { throwPageError } from '#lib/api/pageError.ts';
import { getListingReviews } from '#lib/api/reviews.ts';
import { loadStay } from '#lib/stays/stays.ts';
import type { ListingReviews } from '#lib/trips/types.ts';
import type { PageLoad } from './$types';

const NO_REVIEWS: ListingReviews = { count: 0, average: 0, reviews: [], categories: {} };

export const load: PageLoad = async ({ params, url, fetch, parent }) => {
	const trip = url.searchParams.get('trip');
	if (trip) redirect(307, `/trips/${encodeURIComponent(trip)}`);
	const stay = await loadStay({ fetch, parent }, params.id).catch(throwPageError);
	if (!stay) {
		const booking = url.searchParams.get('booking');
		if (booking) redirect(307, `/trips/${encodeURIComponent(booking)}`);
		error(404, 'We could not find that stay.');
	}
	const reviews = await getListingReviews(params.id, { fetch }).catch(() => NO_REVIEWS);
	return { stay, reviews };
};
