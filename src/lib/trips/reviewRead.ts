import type { BookingReviews, StayPhase } from './types.ts';

export interface ReviewRead {
	readonly reviews: BookingReviews | null;
	readonly failed: boolean;
}

export async function readTripReviews(
	phase: StayPhase,
	load: () => Promise<BookingReviews>,
	known: BookingReviews | null
): Promise<ReviewRead> {
	if (phase !== 'completed') return { reviews: null, failed: false };
	try {
		return { reviews: await load(), failed: false };
	} catch (error) {
		console.warn('Could not load the reviews', error);
		return { reviews: known, failed: true };
	}
}
