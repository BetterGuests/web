import { api } from '#lib/api/api.ts';
import {
	isRecord,
	readArray,
	readBoolean,
	readField,
	readNumber,
	readOptionalString,
	readString
} from '#lib/api/json.ts';
import { parseReviewSummary } from '#lib/api/reviewSummary.ts';
import type { FetchOptions } from '#lib/api/types.ts';
import { REVIEW_CATEGORIES } from '#lib/trips/trips.ts';
import type {
	BookingReviews,
	CategoryScores,
	ListingReviews,
	PendingReview,
	Review,
	ReviewList,
	ReviewSummary
} from '#lib/trips/types.ts';

function parseReview(raw: unknown): Review {
	return {
		id: readString(raw, 'id'),
		listingTitle: readString(raw, 'listing_title'),
		authorRole: readString(raw, 'author_role') === 'host' ? 'host' : 'guest',
		authorName: readString(raw, 'author_name', 'Guest'),
		rating: readNumber(raw, 'rating'),
		comment: readString(raw, 'comment'),
		createdAt: readString(raw, 'created_at')
	};
}

function optionalReview(raw: unknown): Review | undefined {
	return isRecord(raw) ? parseReview(raw) : undefined;
}

function parseList(raw: unknown): ReviewList {
	return {
		count: readNumber(raw, 'count'),
		average: readNumber(raw, 'average'),
		reviews: readArray(raw, 'reviews').map(parseReview)
	};
}

function parseScores(raw: unknown): CategoryScores {
	const scores: CategoryScores = {};
	for (const { key } of REVIEW_CATEGORIES) {
		const score = readField(raw, key);
		if (typeof score === 'number') scores[key] = score;
	}
	return scores;
}

export async function getListingReviews(
	listingId: string,
	options: FetchOptions = {}
): Promise<ListingReviews> {
	const raw = await api(`/api/v1/listings/${encodeURIComponent(listingId)}/reviews`, options);
	return { ...parseList(raw), categories: parseScores(readField(raw, 'categories')) };
}

/** Newest published reviews across several listings, in one request. */
export async function getReviewsForListings(
	listingIds: readonly string[],
	options: FetchOptions = {}
): Promise<Review[]> {
	if (listingIds.length === 0) return [];
	const query = new URLSearchParams(listingIds.map((id) => ['listing_id', id]));
	const raw = await api(`/api/v1/reviews?${query}`, options);
	return readArray(raw, 'reviews').map(parseReview);
}

export async function getBookingReviews(bookingId: string): Promise<BookingReviews> {
	const raw = await api(`/api/v1/bookings/${encodeURIComponent(bookingId)}/reviews`);
	return {
		listingTitle: readString(raw, 'listing_title'),
		role: readString(raw, 'role') === 'host' ? 'host' : 'guest',
		subjectName: readString(raw, 'subject_name'),
		canReview: readBoolean(raw, 'can_review'),
		windowClosesAt: readOptionalString(raw, 'window_closes_at'),
		mine: optionalReview(readField(raw, 'mine')),
		theirs: optionalReview(readField(raw, 'theirs'))
	};
}

export async function getGuestReviews(bookingId: string): Promise<ReviewList> {
	const path = `/api/v1/hosting/bookings/${encodeURIComponent(bookingId)}/guest-reviews`;
	return parseList(await api(path));
}

export async function getConversationGuestReviews(conversationId: string): Promise<ReviewList> {
	const id = encodeURIComponent(conversationId);
	return parseList(await api(`/api/v1/hosting/conversations/${id}/guest-reviews`));
}

export async function getListingReviewSummary(listingId: string): Promise<ReviewSummary> {
	const path = `/api/v1/listings/${encodeURIComponent(listingId)}/reviews/summary`;
	return parseReviewSummary(await api(path));
}

export async function getGuestReviewSummary(bookingId: string): Promise<ReviewSummary> {
	const path = `/api/v1/hosting/bookings/${encodeURIComponent(bookingId)}/guest-reviews/summary`;
	return parseReviewSummary(await api(path));
}

export async function getReviewsAboutMe(): Promise<ReviewList> {
	return parseList(await api('/api/v1/reviews/about-me'));
}

export async function listPendingReviews(): Promise<PendingReview[]> {
	return readArray(await api('/api/v1/reviews/pending'), 'pending').map((raw) => ({
		bookingId: readString(raw, 'booking_id'),
		listingTitle: readString(raw, 'listing_title'),
		role: readString(raw, 'role') === 'host' ? 'host' : 'guest',
		subjectName: readString(raw, 'subject_name'),
		windowClosesAt: readString(raw, 'window_closes_at')
	}));
}

export async function createReview(input: {
	bookingId: string;
	rating: number;
	comment: string;
	categories?: CategoryScores;
}): Promise<void> {
	await api('/api/v1/reviews', {
		method: 'POST',
		body: {
			booking_id: input.bookingId,
			rating: input.rating,
			comment: input.comment,
			categories: input.categories
		}
	});
}
