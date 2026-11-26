import type { BookingDetail } from '#lib/api/bookings.ts';

export type BookingStep = 'reservation' | 'pay' | 'awaiting' | 'trip';

type Progress = Pick<BookingDetail, 'status' | 'paymentStatus' | 'role'>;

const MONEY_SECURED: readonly string[] = ['authorized', 'succeeded'];

export function isConfirmingPayment(booking: Pick<Progress, 'status' | 'paymentStatus'>): boolean {
	return booking.status === 'pending' && MONEY_SECURED.includes(booking.paymentStatus);
}

export function bookingStep(booking: Progress): BookingStep {
	if (booking.role === 'host') return 'reservation';
	if (booking.status === 'pending') return isConfirmingPayment(booking) ? 'awaiting' : 'pay';
	if (booking.status === 'requested' || booking.status === 'declined') return 'awaiting';
	return 'trip';
}
