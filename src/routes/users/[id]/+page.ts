import { error } from '@sveltejs/kit';
import { getListingReviews } from '#lib/api/reviews.ts';
import { loadHost } from '#lib/stays/stays.ts';
import type { PageLoad } from './$types';

const MAX_REVIEWED_LISTINGS = 12;

export const load: PageLoad = async ({ params, fetch, parent }) => {
	const host = await loadHost({ fetch, parent }, params.id);
	if (!host) error(404, 'We could not find that host.');
	const found = await Promise.all(
		host.stays
			.filter((stay) => stay.reviewCount > 0)
			.slice(0, MAX_REVIEWED_LISTINGS)
			.map((stay) =>
				getListingReviews(stay.id, { fetch }).then(
					(list) => list.reviews.map((review) => ({ ...review, listingTitle: stay.title })),
					() => []
				)
			)
	);
	const reviews = found
		.flat()
		.sort((first, second) => second.createdAt.localeCompare(first.createdAt));
	return { host, reviews };
};
