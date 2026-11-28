import { readString } from '../api/json.ts';

interface Frame {
	readonly type: string;
	readonly data?: unknown;
}

interface PaidBooking {
	readonly role: string;
	readonly status: string;
	readonly paymentStatus: string;
}

export function confirmedBookingId(frame: Frame): string {
	if (frame.type !== 'booking' || readString(frame.data, 'status') !== 'confirmed') return '';
	return readString(frame.data, 'booking_id');
}

export function wasJustCharged(booking: PaidBooking): boolean {
	return (
		booking.role === 'guest' &&
		booking.status === 'confirmed' &&
		booking.paymentStatus === 'succeeded'
	);
}
