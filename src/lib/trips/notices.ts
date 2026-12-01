import type { BookingRole } from '../api/bookings.ts';

export const REQUEST_CANCELLED = 'Request cancelled. Your dates are free again.';
export const REPORT_SENT = 'Report sent. Our team will look at it.';
export const CHECKED_IN = 'You are checked in.';
export const CHECKED_OUT = 'You are checked out.';
export const PAYMENT_FAILED = 'Your payment did not go through and nothing was charged.';

export function bookingCancelledNotice(viewer: BookingRole, refund?: string): string {
	if (!refund) return 'Booking cancelled.';
	return viewer === 'host'
		? `Booking cancelled. Your guest gets ${refund} back.`
		: `Booking cancelled. ${refund} is on its way back to your card.`;
}

export function requestDecidedNotice(action: 'approve' | 'decline', guestName: string): string {
	return action === 'approve'
		? `Approved. ${guestName} can pay now.`
		: `Denied. ${guestName} was told and your dates are free again.`;
}
