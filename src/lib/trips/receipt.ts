import type { BookingDetail } from '#lib/api/bookings.ts';
import { isConfirmingPayment } from '#lib/checkout/bookingStep.ts';

export type ReceiptNext = 'none' | 'pay' | 'manage' | 'trips' | 'rebook';

export interface TripReceipt {
	readonly status: string;
	readonly heading: string;
	readonly note: string;
	readonly totalLabel: string;
	readonly next: ReceiptNext;
	readonly canCancelRequest: boolean;
}

type Progress = Pick<BookingDetail, 'status' | 'paymentStatus'>;

export function isShownOnStayPage(
	trip: Pick<BookingDetail, 'status' | 'endsOn'>,
	today: string
): boolean {
	return trip.status !== 'completed' && trip.endsOn >= today;
}

export function tripReceipt(trip: Progress): TripReceipt {
	const base = { canCancelRequest: false, totalLabel: 'Total' };
	const paid = trip.paymentStatus === 'succeeded';
	if (trip.status === 'requested') {
		const held = trip.paymentStatus === 'authorized';
		return {
			status: 'Waiting for the host',
			heading: 'Request sent',
			note: 'Your host has 12 hours to answer, never past check-in. You will not be charged until they approve.',
			totalLabel: held ? 'Total on hold' : 'Total',
			next: 'none',
			canCancelRequest: true
		};
	}
	if (isConfirmingPayment(trip)) {
		return {
			...base,
			status: 'Confirming payment',
			heading: 'Your host said yes',
			note: 'We are confirming your payment. You do not need to pay again.',
			next: 'trips'
		};
	}
	if (trip.status === 'pending') {
		return {
			...base,
			status: 'Ready to pay',
			heading: 'Your trip',
			note: 'Pay to confirm these dates.',
			next: 'pay'
		};
	}
	if (trip.status === 'declined') {
		return {
			...base,
			status: 'Declined',
			heading: 'Your host can not host these dates',
			note: 'Any payment hold is released. Try other dates or another stay.',
			next: 'rebook'
		};
	}
	if (trip.status === 'cancelled') {
		return {
			...base,
			status: 'Cancelled',
			heading: 'Booking cancelled',
			note: 'Your dates are free again.',
			next: 'rebook'
		};
	}
	return {
		...base,
		status: 'Confirmed',
		heading: 'You are booked',
		note: paid ? 'Your payment went through.' : '',
		totalLabel: paid ? 'Total paid' : 'Total',
		next: 'manage'
	};
}
