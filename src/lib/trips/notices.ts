export const REQUEST_CANCELLED = 'Request cancelled';
export const REPORT_SENT = 'Report sent';
export const CHECKED_IN = 'You are checked in.';
export const CHECKED_OUT = 'You are checked out.';
export const BOOKING_CANCELLED = 'Booking cancelled.';
export const REQUEST_SENT = 'Requested';

export function requestDecidedNotice(action: 'approve' | 'decline', guestName: string): string {
	return action === 'approve'
		? `Approved. ${guestName} is confirmed.`
		: `Request from ${guestName} denied.`;
}
