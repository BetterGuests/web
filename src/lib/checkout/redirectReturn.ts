export const PENDING_BOOKING_KEY = 'checkout-pending-booking';

export type RedirectOutcome = 'none' | 'secured' | 'abandoned';

const SECURED: readonly string[] = ['succeeded', 'processing', 'pending'];

export function redirectOutcome(
	params: Pick<URLSearchParams, 'get'>,
	bookingId: string,
	pendingBookingId: string | null
): RedirectOutcome {
	const status = params.get('redirect_status');
	if (!status || !bookingId || pendingBookingId !== bookingId) return 'none';
	return SECURED.includes(status) ? 'secured' : 'abandoned';
}
