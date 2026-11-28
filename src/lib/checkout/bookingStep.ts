import type { BookingDetail } from '#lib/api/bookings.ts';

const MONEY_SECURED: readonly string[] = ['authorized', 'succeeded'];

export function isConfirmingPayment(
	booking: Pick<BookingDetail, 'status' | 'paymentStatus'>
): boolean {
	return booking.status === 'pending' && MONEY_SECURED.includes(booking.paymentStatus);
}
