import { isBookedNight, type BookedRange } from './availability.ts';
import type { CategoryKey, ListingReviews } from '#lib/trips/types.ts';

const FAVORITE_MIN_RATING = 4.9;
const FAVORITE_MIN_REVIEWS = 5;
export const RARE_FIND_WINDOW_NIGHTS = 60;
const RARE_FIND_MIN_TAKEN_SHARE = 0.6;
const HIGHLIGHT_MIN_SCORE = 4.9;
const HIGHLIGHT_MIN_REVIEWS = 3;
const MAX_REVIEW_HIGHLIGHTS = 2;

export interface ReviewHighlight {
	readonly key: CategoryKey;
	readonly icon: string;
	readonly title: string;
}

const REVIEW_HIGHLIGHTS: readonly ReviewHighlight[] = [
	{
		key: 'communication',
		icon: 'chat',
		title: 'Warm, helpful hosting'
	},
	{
		key: 'cleanliness',
		icon: 'sun',
		title: 'Sparkling clean'
	},
	{
		key: 'check_in',
		icon: 'key',
		title: 'Smooth check-in'
	},
	{
		key: 'location',
		icon: 'pin',
		title: 'Great location'
	}
];

export function guestFavoriteBadge(rating: number | null, reviewCount: number): string | undefined {
	if (rating === null || rating < FAVORITE_MIN_RATING) return undefined;
	return reviewCount >= FAVORITE_MIN_REVIEWS ? 'Guest favorite' : undefined;
}

export function isRareFind(booked: readonly BookedRange[], today: Date): boolean {
	const taken = Array.from({ length: RARE_FIND_WINDOW_NIGHTS }, (_, offset) =>
		isBookedNight(new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset), booked)
	).filter(Boolean).length;
	return taken >= RARE_FIND_WINDOW_NIGHTS * RARE_FIND_MIN_TAKEN_SHARE;
}

export function reviewHighlights(
	reviews: Pick<ListingReviews, 'count' | 'categories'>
): ReviewHighlight[] {
	if (reviews.count < HIGHLIGHT_MIN_REVIEWS) return [];
	return REVIEW_HIGHLIGHTS.filter(
		({ key }) => (reviews.categories[key] ?? 0) >= HIGHLIGHT_MIN_SCORE
	).slice(0, MAX_REVIEW_HIGHLIGHTS);
}
