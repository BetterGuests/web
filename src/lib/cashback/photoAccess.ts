import type { CashbackTrip, PhotoAccess } from '#lib/cashback/types.ts';
import type { StayPhase } from '#lib/trips/types.ts';

export type PhotoButton = 'send' | 'status' | 'none';

const LEFT: readonly StayPhase[] = ['checked_out', 'completed'];

/**
 * What the server says about cash back photos for a trip. A server older than
 * the photo-state change sends no `photos`; then photos count as open only when
 * the server's own stay phase says the guest has left and it allows earning.
 */
export function photoAccess(
	trip: Pick<CashbackTrip, 'photos' | 'canEarn'> | null | undefined,
	phase?: StayPhase
): PhotoAccess | null {
	if (!trip) return null;
	if (trip.photos) return trip.photos;
	const left = phase !== undefined && LEFT.includes(phase);
	return {
		state: left && trip.canEarn ? 'open' : 'before_checkout',
		checkedOut: left,
		submitted: false
	};
}

/**
 * Which cash back photo button a trip shows. Never one before checkout: photos
 * open only after the stay ends, and the server enforces it on every upload.
 */
export function photoButton(access: PhotoAccess | null): PhotoButton {
	if (!access) return 'none';
	if (access.state === 'open') return 'send';
	if (access.state === 'closed' && access.submitted) return 'status';
	const mustVerify = access.state === 'not_eligible' && access.reason === 'verification_required';
	if (mustVerify && access.checkedOut) return 'send';
	return 'none';
}

export function canSendPhotos(access: PhotoAccess | null): boolean {
	return access?.state === 'open';
}
