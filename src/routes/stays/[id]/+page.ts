import { error } from '@sveltejs/kit';
import { throwPageError } from '#lib/api/pageError.ts';
import { getListingReviews } from '#lib/api/reviews.ts';
import { loadStay } from '#lib/stays/stays.ts';
import type { ListingReviews } from '#lib/trips/types.ts';
import type { PageLoad } from './$types';

const NO_REVIEWS: ListingReviews = { count: 0, average: 0, reviews: [], categories: {} };

export const load: PageLoad = async ({ params, fetch, parent }) => {
	const stay = await loadStay({ fetch, parent }, params.id).catch(throwPageError);
	if (!stay) error(404, 'We could not find that stay.');
	const reviews = await getListingReviews(params.id, { fetch }).catch(() => NO_REVIEWS);
	return { stay, reviews };
};
