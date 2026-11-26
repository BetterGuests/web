import type { Review } from './types.ts';

export interface RatingShare {
	readonly stars: number;
	readonly share: number;
}

const STAR_ROWS = [5, 4, 3, 2, 1];

export function ratingSpread(reviews: readonly Review[], totalCount: number): RatingShare[] {
	if (reviews.length === 0 || reviews.length < totalCount) return [];
	return STAR_ROWS.map((stars) => ({
		stars,
		share: reviews.filter((review) => Math.round(review.rating) === stars).length / reviews.length
	}));
}
