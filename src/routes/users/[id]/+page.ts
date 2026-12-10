import { getReviewsForListings } from '#lib/api/reviews.ts';
import { accountView, hostView, isAccountId, type ProfileView } from '#lib/stays/profileView.ts';
import { loadHost, loadPublicProfile, loadStays } from '#lib/stays/stays.ts';
import type { Review } from '#lib/trips/types.ts';
import type { PageLoad } from './$types';

const MAX_REVIEWED_LISTINGS = 12;

async function loadView(
	context: Parameters<typeof loadHost>[0],
	id: string
): Promise<ProfileView | null> {
	if (!isAccountId(id)) {
		const host = await loadHost(context, id);
		return host && hostView(host);
	}
	const profile = await loadPublicProfile(context, id);
	if (!profile) return null;
	const stays = profile.listingIds.length > 0 ? await loadStays(context) : [];
	return accountView(profile, stays);
}

async function loadReviews(
	profile: ProfileView | null,
	context: Pick<Parameters<typeof loadHost>[0], 'fetch'>
): Promise<Review[]> {
	if (!profile) return [];
	const reviewed = profile.stays
		.filter((stay) => stay.reviewCount > 0)
		.slice(0, MAX_REVIEWED_LISTINGS)
		.map((stay) => stay.id);
	const found = await getReviewsForListings(reviewed, { fetch: context.fetch }).catch(() => []);
	return found.toSorted((first, second) => second.createdAt.localeCompare(first.createdAt));
}

export const load: PageLoad = ({ params, fetch, parent }) => {
	const profile = loadView({ fetch, parent }, params.id).catch((): null => null);
	const reviews = profile.then((view) => loadReviews(view, { fetch }));
	return { profile, reviews };
};
