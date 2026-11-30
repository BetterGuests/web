import type { BookingDetail } from '#lib/api/bookings.ts';
import { isConfirmingPayment } from '#lib/checkout/bookingStep.ts';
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
	readonly totalLabel: string;
	readonly canWithdraw: boolean;
	readonly steps: readonly TripStep[];
}

export type TripCardBooking = Pick<
	BookingDetail,
	| 'status'
	| 'paymentStatus'
	| 'role'
	| 'startsOn'
	| 'endsOn'
	| 'hostName'
	| 'guestName'
	| 'declineReason'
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
			? say(
					'How was your stay?',
					`Three quick taps. ${booking.hostName} reviews you too.`,
					'review'
				)
			: say(
					`How was ${booking.guestName}?`,
					'Three quick taps. It helps other hosts say yes.',
					'review'
				);
	}
	if (reviews?.mine ?? reviews?.theirs) return say('Stay finished', '', 'see_reviews');
	return say('Stay finished', '', guest ? 'rebook' : 'none');
}

function guestStayNext(moments: Moments, stay: TripStay): Next {
	const window = checkoutWindow(stay, moments.now);
	if (stay.phase === 'completed') return reviewNext(moments);
	if (stay.canCheckIn) {
		return say(
			'Check-in is open',
			`Tell ${moments.booking.hostName} once you are inside.`,
			'check_in'
		);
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
			return say('You are checked out', 'Finish the last steps and leave a review.', 'checkout');
		case 'checked_in':
			return say(
				'Enjoy your stay',
				`Checkout steps open ${formatMoment(stay.checkOutOpensAt, stay.timeZone)}.`
			);
		case 'arrival_ready':
		case 'check_in_open':
			return say('Almost time', `Check-in is ${formatMoment(stay.checkInAt, stay.timeZone)}.`);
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
			return say(`${guest} has left`, 'Check the task photos before review closes.');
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
	const released = 'Any hold on your card is released. Try other dates.';
	return declineReason ? `${hostName} said: “${declineReason}”\n\n${released}` : released;
}

function guestNext(moments: Moments): Next {
	const { booking, stay } = moments;
	const host = booking.hostName;
	switch (booking.status) {
		case 'requested':
			return say(
				`Waiting for ${host}`,
				booking.paymentStatus === 'authorized'
					? 'They have 12 hours to answer, never past check-in. Your card is on hold and is charged only if they approve.'
					: 'We are confirming the hold on your card. You are charged only if they approve.'
			);
		case 'pending':
			return isConfirmingPayment(booking)
				? say(`${host} said yes`, 'We are taking your payment. You do not need to pay again.')
				: say('Pay to confirm', `${host} approved these dates.`, 'pay');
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
		case 'requested':
			return booking.paymentStatus === 'authorized'
				? say(
						`${guest} wants to stay`,
						'Answer within 12 hours, never past check-in. They are charged only if you approve.',
						'approve'
					)
				: say(`${guest} wants to stay`, 'We are still confirming the hold on their card.');
		case 'pending':
			return isConfirmingPayment(booking)
				? say('You said yes', 'We are taking the payment.')
				: say('Waiting for payment', `${guest} has not paid yet.`);
		case 'declined':
			return say('You denied this request', 'Your dates are open again.');
		case 'cancelled':
			return say('Booking cancelled');
		case 'completed':
			return stay ? hostStayNext(moments, stay) : reviewNext(moments);
		case 'confirmed':
			return stay ? hostStayNext(moments, stay) : say('Booked');
	}
}

function currentStep({ booking, stay, reviews }: Moments): number {
	if (booking.status === 'requested' || booking.status === 'pending') return 1;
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
	const moment = (iso: string | undefined, day: string) =>
		stay && iso ? formatMoment(iso, stay.timeZone) : dayOf(day);
	const steps: Omit<TripStep, 'state'>[] = [
		{ key: 'request', label: guest ? 'Request sent' : 'Request received', detail: '' },
		{
			key: 'approval',
			label: approvalLabel(booking.role, booking.status !== 'requested', booking.hostName),
			detail:
				booking.status === 'requested'
					? guest
						? 'Your card is charged then.'
						: 'The card is charged then.'
					: ''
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

function totalLabel({ status, paymentStatus }: TripCardBooking): string {
	if (status === 'cancelled' || status === 'declined') return 'Total';
	if (paymentStatus === 'succeeded') return 'Total paid';
	if (paymentStatus === 'authorized') return 'Total on hold';
	return 'Total';
}

export function tripCard(moments: Moments): TripCardModel {
	const { booking } = moments;
	const guest = booking.role === 'guest';
	const open = booking.status === 'requested' || booking.status === 'pending';
	return {
		...(guest ? guestNext(moments) : hostNext(moments)),
		totalLabel: totalLabel(booking),
		canWithdraw: guest && open && !isConfirmingPayment(booking),
		steps: stepsFor(moments)
	};
}
