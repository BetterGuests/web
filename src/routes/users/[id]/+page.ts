import { error } from '@sveltejs/kit';
import { getReviewsForListings } from '#lib/api/reviews.ts';
import { loadHost } from '#lib/stays/stays.ts';
import type { PageLoad } from './$types';

const MAX_REVIEWED_LISTINGS = 12;

export const load: PageLoad = async ({ params, fetch, parent }) => {
	const host = await loadHost({ fetch, parent }, params.id);
	if (!host) error(404, 'We could not find that host.');
	const reviewed = host.stays
		.filter((stay) => stay.reviewCount > 0)
		.slice(0, MAX_REVIEWED_LISTINGS)
		.map((stay) => stay.id);
	const found = await getReviewsForListings(reviewed, { fetch }).catch(() => []);
	const reviews = found.toSorted((first, second) =>
		second.createdAt.localeCompare(first.createdAt)
	);
	return { host, reviews };
};
