import type { PublicProfile } from '../api/publicProfile.ts';
import type { ReviewList } from '../trips/types.ts';
import type { HostProfile, Stay } from './types.ts';

export interface ProfileView {
	readonly key: string;
	readonly name: string;
	readonly avatarUrl: string;
	readonly meta: string;
	readonly verifiedLabel?: string;
	readonly stays: Stay[];
	readonly guestReviews: ReviewList;
}

const ACCOUNT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NO_REVIEWS: ReviewList = { count: 0, average: 0, reviews: [] };

export function isAccountId(id: string): boolean {
	return ACCOUNT_ID.test(id);
}

export function hostView(host: HostProfile): ProfileView {
	const replies = host.replies ? ` · ${host.replies}` : '';
	return {
		key: host.id,
		name: host.name,
		avatarUrl: host.avatarUrl,
		meta: `Hosting since ${host.since}${replies}`,
		verifiedLabel: 'Verified host',
		stays: [...host.stays],
		guestReviews: NO_REVIEWS
	};
}

function monthAndYear(timestamp: string): string {
	const date = new Date(timestamp);
	if (Number.isNaN(date.getTime())) return '';
	return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function accountView(profile: PublicProfile, allStays: readonly Stay[]): ProfileView {
	const listed = new Set(profile.listingIds);
	const since = monthAndYear(profile.memberSince);
	return {
		key: profile.id,
		name: profile.name,
		avatarUrl: profile.avatarUrl,
		meta: since ? `Member since ${since}` : '',
		verifiedLabel: profile.verified ? 'ID verified' : undefined,
		stays: allStays.filter((stay) => listed.has(stay.id)),
		guestReviews: profile.guestReviews
	};
}
