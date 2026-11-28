import type { BookingReviews } from './types.ts';

export type ReviewState = 'open' | 'written' | 'closed' | 'not_yet';

export function reviewState(
	reviews: Pick<BookingReviews, 'canReview' | 'mine' | 'windowClosesAt'>
): ReviewState {
	if (reviews.canReview) return 'open';
	if (reviews.mine) return 'written';
	return reviews.windowClosesAt ? 'closed' : 'not_yet';
}

export function reviewWindowClosed(closesAt: string | undefined, now: Date = new Date()): boolean {
	return closesAt !== undefined && Date.parse(closesAt) <= now.getTime();
}

export function waitingForOtherReview(
	subjectName: string,
	closesAt: string | undefined,
	now: Date = new Date()
): string {
	if (!closesAt) return '';
	if (reviewWindowClosed(closesAt, now)) {
		return `The time to review this stay has passed. ${subjectName} did not write a review.`;
	}
	const closesOn = new Date(closesAt).toLocaleDateString('en-US', {
		month: 'long',
		day: 'numeric'
	});
	return `If ${subjectName} writes a review, you will see it here. Yours shows to others then, or on ${closesOn}.`;
}
