import { readArray, readBoolean, readField, readOptionalString, readString } from './json.ts';
import { api } from './api.ts';
import { parseReviewList } from './reviews.ts';
import type { FetchOptions } from './types.ts';
import type { ReviewList } from '../trips/types.ts';

export interface PublicProfile {
	readonly id: string;
	readonly name: string;
	readonly avatarUrl: string;
	readonly memberSince: string;
	readonly verified: boolean;
	readonly listingIds: readonly string[];
	readonly guestReviews: ReviewList;
}

export function parsePublicProfile(raw: unknown): PublicProfile {
	return {
		id: readString(raw, 'id'),
		name: readString(raw, 'name', 'Guest'),
		avatarUrl: readOptionalString(raw, 'avatar_url') ?? '',
		memberSince: readString(raw, 'member_since'),
		verified: readBoolean(raw, 'verified'),
		listingIds: readArray(raw, 'listing_ids').filter((id) => typeof id === 'string'),
		guestReviews: parseReviewList(readField(raw, 'guest_reviews'))
	};
}

export async function getPublicProfile(
	userId: string,
	options: FetchOptions = {}
): Promise<PublicProfile> {
	const path = `/api/v1/users/${encodeURIComponent(userId)}`;
	return parsePublicProfile(await api(path, options));
}

export async function getOwnProfile(): Promise<PublicProfile> {
	return parsePublicProfile(await api('/api/v1/profile'));
}
