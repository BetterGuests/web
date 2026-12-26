import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tripCard, type TripCardBooking } from './tripCard.ts';
import type { BookingReviews, TripStay } from './types.ts';

const NOW = new Date('2026-12-03T18:00:00Z');

const booking = (
	status: TripCardBooking['status'],
	role: TripCardBooking['role'] = 'guest'
): TripCardBooking => ({
	status,
	role,
	startsOn: '2026-12-10',
	endsOn: '2026-12-13',
	hostName: 'Dana',
	guestName: 'Sam'
});

const stay = (change: Partial<TripStay> = {}): TripStay => ({
	bookingId: 'b1',
	listingId: 'l1',
	listingTitle: 'Juniper Cabin',
	role: 'guest',
	phase: 'upcoming',
	startsOn: '2026-12-10',
	endsOn: '2026-12-13',
	checkInAt: '2026-12-10T23:00:00Z',
	checkOutAt: '2026-12-13T18:00:00Z',
	arrivalOpensAt: '2026-12-08T23:00:00Z',
	checkOutOpensAt: '2026-12-13T15:00:00Z',
	timeZone: 'America/Phoenix',
	canCheckIn: false,
	canCheckOut: false,
	...change
});

const reviews = (change: Partial<BookingReviews> = {}): BookingReviews => ({
	listingTitle: 'Juniper Cabin',
	role: 'guest',
	subjectName: 'Dana',
	canReview: false,
	...change
});

const card = (
	about: TripCardBooking,
	at: TripStay | null = null,
	found: BookingReviews | null = null
) => tripCard({ booking: about, stay: at, reviews: found, now: NOW });

const current = (model: ReturnType<typeof card>) =>
	model.steps.find((step) => step.state === 'now')?.key;

void test('a request says Requested and can be withdrawn', () => {
	const model = card(booking('requested'));
	assert.equal(model.headline, 'Requested');
	assert.equal(model.action, 'none');
	assert.equal(model.canWithdraw, true);
	assert.equal(current(model), 'approval');
});

void test('declined and cancelled trips offer other dates and show no progress', () => {
	for (const status of ['declined', 'cancelled'] as const) {
		const model = card(booking(status));
		assert.equal(model.action, 'rebook');
		assert.deepEqual(model.steps, []);
	}
});

void test('an upcoming trip says when entry details open', () => {
	const model = card(booking('confirmed'), stay());
	assert.equal(model.headline, 'You are booked');
	assert.match(model.note, /Entry details open .*Dec 8/);
	assert.equal(current(model), 'check_in');
});

void test('check-in is the one action once it opens', () => {
	const model = card(booking('confirmed'), stay({ phase: 'check_in_open', canCheckIn: true }));
	assert.equal(model.action, 'check_in');
});

void test('checkout appears only after its window opens', () => {
	const early = card(booking('confirmed'), stay({ phase: 'checked_in' }));
	assert.equal(early.action, 'none');
	assert.equal(current(early), 'check_out');
	const open = card(
		booking('confirmed'),
		stay({ phase: 'checked_in', checkOutOpensAt: '2026-12-03T17:00:00Z', canCheckOut: true })
	);
	assert.equal(open.action, 'checkout');
});

void test('a finished stay asks for a review until one is written', () => {
	const done = stay({ phase: 'completed' });
	const waiting = card(booking('completed'), done, reviews({ canReview: true }));
	assert.equal(waiting.action, 'review');
	assert.equal(current(waiting), 'review');
	const written = card(
		booking('completed'),
		done,
		reviews({
			mine: {
				id: 'r1',
				listingTitle: 'Juniper Cabin',
				authorRole: 'guest',
				authorName: 'Sam',
				rating: 5,
				comment: '',
				createdAt: '2026-12-14T00:00:00Z'
			}
		})
	);
	assert.equal(written.action, 'see_reviews');
	assert.ok(written.steps.every((step) => step.state === 'done'));
});

void test('a host can approve a request', () => {
	assert.equal(card(booking('requested', 'host')).action, 'approve');
});

void test('a host is never offered the guest steps', () => {
	const model = card(
		booking('confirmed', 'host'),
		stay({ role: 'host', phase: 'checked_in', canCheckOut: true })
	);
	assert.equal(model.action, 'none');
	assert.equal(model.canWithdraw, false);
	assert.equal(model.headline, 'Sam is staying');
});

void test('a guest reads why the host rejected them', () => {
	const model = card({ ...booking('declined'), declineReason: 'Away that week.' });
	assert.match(model.note, /^Dana said: “Away that week\.”/);
});

void test('a paid place says what happens to the card at each step', () => {
	const paid = (
		status: TripCardBooking['status'],
		payment: NonNullable<TripCardBooking['payment']>,
		at: TripStay | null = null
	) => card({ ...booking(status), payment }, at);

	const paying = paid('awaiting_payment', 'finish_paying');
	assert.equal(paying.headline, 'Finish paying');
	assert.equal(paying.action, 'pay');
	assert.equal(paying.canWithdraw, true);
	assert.equal(current(paying), 'request');
	assert.match(paying.note, /charged only if Dana accepts/);

	const waiting = paid('requested', 'card_held');
	assert.equal(waiting.headline, 'Waiting for Dana');
	assert.match(waiting.note, /held, not charged/);
	assert.equal(waiting.canWithdraw, true);

	const booked = paid('confirmed', 'paid', stay());
	assert.equal(booked.headline, 'You are booked');
	assert.match(booked.note, /^Paid\. Entry details open/);

	const failed = paid('cancelled', 'failed');
	assert.equal(failed.headline, 'Your payment did not go through');
	assert.match(failed.note, /not charged/);
	assert.equal(failed.action, 'rebook');

	assert.match(
		paid('declined', 'hold_released').note,
		/not charged.*released the hold.*bank can take a few days/
	);
	assert.match(paid('cancelled', 'releasing_hold').note, /releasing the hold/);
	assert.match(paid('cancelled', 'refund_due').note, /get all of it back/);
	assert.equal(paid('cancelled', 'not_finished').headline, 'Payment not finished');
});

void test('a host sees a pending payment until the card is charged', () => {
	const hosted = (payment?: TripCardBooking['payment'], at: TripStay | null = null) =>
		card({ ...booking('confirmed', 'host'), payment }, at);

	const opened = stay({ role: 'host', phase: 'check_in_open' });
	for (const at of [null, opened]) {
		const pending = hosted('charging', at);
		assert.equal(pending.headline, 'Payment pending');
		assert.match(pending.note, /charging Sam’s card/);
	}
	assert.equal(hosted('paid').headline, 'Booked');
	assert.equal(hosted('paid', opened).headline, 'Check-in is open');
	assert.equal(hosted().headline, 'Booked');
});
