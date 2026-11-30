import { error } from '@sveltejs/kit';
import { getReviewsForListings } from '#lib/api/reviews.ts';
import { accountView, hostView, isAccountId, type ProfileView } from '#lib/stays/profileView.ts';
import { loadHost, loadPublicProfile, loadStays } from '#lib/stays/stays.ts';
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

export const load: PageLoad = async ({ params, fetch, parent }) => {
	const profile = await loadView({ fetch, parent }, params.id);
	if (!profile) error(404, 'We could not find that profile.');
	const reviewed = profile.stays
		.filter((stay) => stay.reviewCount > 0)
		.slice(0, MAX_REVIEWED_LISTINGS)
		.map((stay) => stay.id);
	const found = await getReviewsForListings(reviewed, { fetch }).catch(() => []);
	const reviews = found.toSorted((first, second) =>
		second.createdAt.localeCompare(first.createdAt)
	);
	return { profile, reviews };
};
