import type { BookingDetail, PaymentState } from '#lib/api/bookings.ts';
import { checkoutWindow } from '#lib/trips/checkoutWindow.ts';
import { formatMoment } from '#lib/trips/trips.ts';
import type { BookingReviews, TripStay } from '#lib/trips/types.ts';

export type TripAction =
	'none' | 'pay' | 'approve' | 'check_in' | 'checkout' | 'review' | 'see_reviews' | 'rebook';

export type StepState = 'done' | 'now' | 'todo';

export interface TripStep {
	readonly key: 'request' | 'approval' | 'check_in' | 'check_out' | 'review';
	readonly label: string;
	readonly detail: string;
	readonly state: StepState;
}

export interface TripCardModel {
	readonly headline: string;
	readonly note: string;
	readonly action: TripAction;
	readonly canWithdraw: boolean;
	readonly steps: readonly TripStep[];
}

export type TripCardBooking = Pick<
	BookingDetail,
	'status' | 'role' | 'startsOn' | 'endsOn' | 'hostName' | 'guestName' | 'declineReason' | 'payment'
>;

interface Moments {
	readonly booking: TripCardBooking;
	readonly stay: TripStay | null;
	readonly reviews: BookingReviews | null;
	readonly now: Date;
}

type Next = Pick<TripCardModel, 'headline' | 'note' | 'action'>;

const REVIEW_STEP = 4;
const STEP_COUNT = 5;

function say(headline: string, note = '', action: TripAction = 'none'): Next {
	return { headline, note, action };
}

function dayOf(isoDate: string): string {
	const moment = new Date(`${isoDate}T00:00:00Z`);
	return moment.toLocaleDateString('en-US', {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		timeZone: 'UTC'
	});
}

function reviewNext({ booking, reviews }: Moments): Next {
	const guest = booking.role === 'guest';
	if (reviews?.canReview) {
		return guest
			? say('How was your stay?', '', 'review')
			: say(`How was ${booking.guestName}?`, 'Other hosts see your rating.', 'review');
	}
	if (reviews?.mine ?? reviews?.theirs) return say('Stay finished', '', 'see_reviews');
	return say('Stay finished', '', guest ? 'rebook' : 'none');
}

function guestStayNext(moments: Moments, stay: TripStay): Next {
	const window = checkoutWindow(stay, moments.now);
	if (stay.phase === 'completed') return reviewNext(moments);
	if (stay.canCheckIn) {
		return say('Check-in is open', '', 'check_in');
	}
	if (window === 'open') {
		return say(
			'Time to check out',
			`Leave by ${formatMoment(stay.checkOutAt, stay.timeZone)}.`,
			'checkout'
		);
	}
	switch (stay.phase) {
		case 'checked_out':
			return say('You are checked out', '', 'checkout');
		case 'checked_in':
			return say(
				'Checked in',
				`Checkout steps open ${formatMoment(stay.checkOutOpensAt, stay.timeZone)}.`
			);
		case 'arrival_ready':
		case 'check_in_open':
			return say('Check-in soon', `Check-in is ${formatMoment(stay.checkInAt, stay.timeZone)}.`);
		default:
			return say(
				'You are booked',
				stay.arrival
					? `Check-in is ${formatMoment(stay.checkInAt, stay.timeZone)}.`
					: `Entry details open ${formatMoment(stay.arrivalOpensAt, stay.timeZone)}.`
			);
	}
}

function hostStayNext(moments: Moments, stay: TripStay): Next {
	const guest = moments.booking.guestName;
	switch (stay.phase) {
		case 'completed':
			return reviewNext(moments);
		case 'checked_out':
			return say(
				`${guest} has left`,
				`Checked out ${formatMoment(stay.checkOutAt, stay.timeZone)}.`
			);
		case 'checked_in':
			return say(
				`${guest} is staying`,
				`Checkout is ${formatMoment(stay.checkOutAt, stay.timeZone)}.`
			);
		case 'check_in_open':
			return say('Check-in is open', `${guest} has not checked in yet.`);
		case 'arrival_ready':
			return say(
				`${guest} arrives soon`,
				`Check-in is ${formatMoment(stay.checkInAt, stay.timeZone)}.`
			);
		default:
			return say('Booked', `${guest} arrives ${formatMoment(stay.checkInAt, stay.timeZone)}.`);
	}
}

function declinedNote({ hostName, declineReason }: TripCardBooking): string {
	return declineReason ? `${hostName} said: “${declineReason}”` : 'Those dates are open again.';
}

const HOLD_NOTES: Partial<Record<PaymentState, string>> = {
	releasing_hold: 'You are not charged. We are releasing the hold on your card.',
	hold_released:
		'You are not charged. We released the hold. Your bank can take a few days to show it.',
	refund_due: 'Your card was charged after the booking ended. You get all of it back.'
};

function withPayment(next: Next, { status, payment }: TripCardBooking): Next {
	if (!payment) return next;
	const paid = payment === 'paid' && status === 'confirmed' && next.action === 'none';
	const added = paid ? 'Paid.' : (HOLD_NOTES[payment] ?? '');
	return { ...next, note: [added, next.note].filter(Boolean).join(' ') };
}

function paymentNext({ hostName, payment }: TripCardBooking): Next | null {
	switch (payment) {
		case 'finish_paying':
			return say(
				'Finish paying',
				`Your dates are held for 30 minutes. Your card is charged only if ${hostName} accepts.`,
				'pay'
			);
		case 'card_held':
			return say(
				`Waiting for ${hostName}`,
				`${hostName} has 12 hours to answer, or until check-in if sooner. Your card is held, not charged.`
			);
		case 'charging':
			return say(`${hostName} accepted`, 'We are charging your card now.');
		case 'failed':
			return say(
				'Your payment did not go through',
				'You were not charged, and this booking is off.',
				'rebook'
			);
		case 'not_finished':
			return say(
				'Payment not finished',
				'You were not charged. The dates are open again.',
				'rebook'
			);
		default:
			return null;
	}
}

function guestNext(moments: Moments): Next {
	const { booking } = moments;
	return paymentNext(booking) ?? withPayment(bookingNext(moments), booking);
}

function bookingNext(moments: Moments): Next {
	const { booking, stay } = moments;
	const host = booking.hostName;
	switch (booking.status) {
		case 'awaiting_payment':
			return say('Finish paying', '', 'pay');
		case 'requested':
			return say('Requested', `${host} has 12 hours to answer, or until check-in if sooner.`);
		case 'declined':
			return say(`${host} can not host these dates`, declinedNote(booking), 'rebook');
		case 'cancelled':
			return say('Booking cancelled', '', 'rebook');
		case 'completed':
			return stay ? guestStayNext(moments, stay) : reviewNext(moments);
		case 'confirmed':
			return stay ? guestStayNext(moments, stay) : say('You are booked');
	}
}

function hostNext(moments: Moments): Next {
	const { booking, stay } = moments;
	const guest = booking.guestName;
	switch (booking.status) {
		case 'awaiting_payment':
		case 'requested':
			return say(
				`${guest} wants to stay`,
				'Answer within 12 hours, or by check-in if sooner.',
				'approve'
			);
		case 'declined':
			return say('Request denied', 'Dates are open again.');
		case 'cancelled':
			return say(
				'Booking cancelled',
				booking.payment === 'failed' ? `${guest}’s payment did not go through.` : ''
			);
		case 'completed':
			return stay ? hostStayNext(moments, stay) : reviewNext(moments);
		case 'confirmed':
			if (booking.payment === 'charging') {
				return say(
					'Payment pending',
					`We are charging ${guest}’s card. We will tell you when it is paid.`
				);
			}
			return stay ? hostStayNext(moments, stay) : say('Booked');
	}
}

function currentStep({ booking, stay, reviews }: Moments): number {
	if (booking.status === 'awaiting_payment') return 0;
	if (booking.status === 'requested') return 1;
	const phase = stay?.phase ?? (booking.status === 'completed' ? 'completed' : 'upcoming');
	if (phase === 'completed') return reviews?.mine ? STEP_COUNT : REVIEW_STEP;
	if (phase === 'checked_out') return REVIEW_STEP;
	if (phase === 'checked_in') return 3;
	return 2;
}

function approvalLabel(role: TripCardBooking['role'], approved: boolean, host: string): string {
	if (role === 'host') return approved ? 'You approved' : 'Your answer';
	return approved ? `${host} approved` : `${host} approves`;
}

function stepsFor(moments: Moments): TripStep[] {
	const { booking, stay } = moments;
	if (booking.status === 'declined' || booking.status === 'cancelled') return [];
	const current = currentStep(moments);
	const guest = booking.role === 'guest';
	const paying = booking.status === 'awaiting_payment';
	const asked = guest ? 'Request sent' : 'Request received';
	const approved = !paying && booking.status !== 'requested';
	const moment = (iso: string | undefined, day: string) =>
		stay && iso ? formatMoment(iso, stay.timeZone) : dayOf(day);
	const steps: Omit<TripStep, 'state'>[] = [
		{ key: 'request', label: paying ? 'Finish paying' : asked, detail: '' },
		{
			key: 'approval',
			label: approvalLabel(booking.role, approved, booking.hostName),
			detail: ''
		},
		{ key: 'check_in', label: 'Check-in', detail: moment(stay?.checkInAt, booking.startsOn) },
		{ key: 'check_out', label: 'Checkout', detail: moment(stay?.checkOutAt, booking.endsOn) },
		{ key: 'review', label: 'Review', detail: '' }
	];
	return steps.map((step, index) => ({
		...step,
		state: index < current ? 'done' : index === current ? 'now' : 'todo'
	}));
}

export function tripCard(moments: Moments): TripCardModel {
	const { booking } = moments;
	const guest = booking.role === 'guest';
	const open = booking.status === 'requested' || booking.status === 'awaiting_payment';
	return {
		...(guest ? guestNext(moments) : hostNext(moments)),
		canWithdraw: guest && open,
		steps: stepsFor(moments)
	};
}
