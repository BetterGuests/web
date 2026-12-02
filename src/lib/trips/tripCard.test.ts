import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tripCard, type TripCardBooking } from './tripCard.ts';
import type { BookingReviews, TripStay } from './types.ts';

const NOW = new Date('2026-12-03T18:00:00Z');

const booking = (
	status: TripCardBooking['status'],
	paymentStatus: string,
	role: TripCardBooking['role'] = 'guest'
): TripCardBooking => ({
	status,
	paymentStatus,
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

void test('a held request waits on the host and can be withdrawn', () => {
	const model = card(booking('requested', 'authorized'));
	assert.equal(model.headline, 'Waiting for Dana');
	assert.equal(model.action, 'none');
	assert.equal(model.totalLabel, 'Total on hold');
	assert.equal(model.canWithdraw, true);
	assert.equal(current(model), 'approval');
});

void test('a request whose hold has not landed never asks the guest to pay twice', () => {
	const model = card(booking('requested', 'pending'));
	assert.equal(model.action, 'none');
	assert.match(model.note, /Confirming card hold/);
});

void test('an approved booking being charged asks for nothing and cannot be withdrawn', () => {
	const model = card(booking('pending', 'authorized'));
	assert.equal(model.action, 'none');
	assert.equal(model.canWithdraw, false);
});

void test('an approved unpaid booking asks the guest to pay', () => {
	assert.equal(card(booking('pending', 'pending')).action, 'pay');
});

void test('declined and cancelled trips offer other dates and show no progress', () => {
	for (const status of ['declined', 'cancelled'] as const) {
		const model = card(booking(status, 'canceled'));
		assert.equal(model.action, 'rebook');
		assert.deepEqual(model.steps, []);
		assert.equal(model.totalLabel, 'Total');
	}
});

void test('an upcoming trip says when entry details open', () => {
	const model = card(booking('confirmed', 'succeeded'), stay());
	assert.equal(model.headline, 'You are booked');
	assert.match(model.note, /Entry details open .*Dec 8/);
	assert.equal(model.totalLabel, 'Total paid');
	assert.equal(current(model), 'check_in');
});

void test('a confirmed booking without a captured payment does not claim paid', () => {
	assert.equal(card(booking('confirmed', '')).totalLabel, 'Total');
});

void test('check-in is the one action once it opens', () => {
	const model = card(
		booking('confirmed', 'succeeded'),
		stay({ phase: 'check_in_open', canCheckIn: true })
	);
	assert.equal(model.action, 'check_in');
});

void test('checkout appears only after its window opens', () => {
	const early = card(booking('confirmed', 'succeeded'), stay({ phase: 'checked_in' }));
	assert.equal(early.action, 'none');
	assert.equal(current(early), 'check_out');
	const open = card(
		booking('confirmed', 'succeeded'),
		stay({ phase: 'checked_in', checkOutOpensAt: '2026-12-03T17:00:00Z', canCheckOut: true })
	);
	assert.equal(open.action, 'checkout');
});

void test('a finished stay asks for a review until one is written', () => {
	const done = stay({ phase: 'completed' });
	const waiting = card(booking('completed', 'succeeded'), done, reviews({ canReview: true }));
	assert.equal(waiting.action, 'review');
	assert.equal(current(waiting), 'review');
	const written = card(
		booking('completed', 'succeeded'),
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

void test('a host approves only a request whose card is held', () => {
	assert.equal(card(booking('requested', 'authorized', 'host')).action, 'approve');
	assert.equal(card(booking('requested', 'pending', 'host')).action, 'none');
});

void test('a host is never offered the guest steps', () => {
	const model = card(
		booking('confirmed', 'succeeded', 'host'),
		stay({ role: 'host', phase: 'checked_in', canCheckOut: true })
	);
	assert.equal(model.action, 'none');
	assert.equal(model.canWithdraw, false);
	assert.equal(model.headline, 'Sam is staying');
});

void test('a guest reads why the host rejected them', () => {
	const model = card({ ...booking('declined', 'canceled'), declineReason: 'Away that week.' });
	assert.match(model.note, /^Dana said: “Away that week\.”/);
});
