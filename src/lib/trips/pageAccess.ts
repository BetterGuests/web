import type { BookingStatus } from '../api/bookings.ts';
import type { VerificationStatus } from '../auth/types.ts';
import type { BookingReviews, StayPhase, TripStay } from './types.ts';

const CHECKING_OUT: readonly StayPhase[] = ['check_in_open', 'checked_in', 'checked_out'];
const PHOTO_PHASES: readonly StayPhase[] = [...CHECKING_OUT, 'completed'];
const ID_CHECK_PATH = /^\/verify(?:[/?#]|$)/;

export function showsCheckout(
	stay: Pick<TripStay, 'role' | 'phase'>,
	reviews: Pick<BookingReviews, 'canReview'> | null
): boolean {
	if (stay.role !== 'guest') return false;
	if (stay.phase === 'completed') return reviews?.canReview ?? true;
	return CHECKING_OUT.includes(stay.phase);
}

export function showsCashbackPhotos(stay: Pick<TripStay, 'role' | 'phase'>): boolean {
	return stay.role === 'guest' && PHOTO_PHASES.includes(stay.phase);
}

export function isCalledOff(status: BookingStatus): boolean {
	return status === 'cancelled' || status === 'declined';
}

export function leaveIdCheckTo(next: string | null): string | null {
	return next && !ID_CHECK_PATH.test(next) ? next : null;
}

export function verifiedReturnPath(
	{ verified, status }: { verified: boolean; status: VerificationStatus },
	next: string | null
): string | null {
	return verified && status !== 'needs_review' ? leaveIdCheckTo(next) : null;
}
