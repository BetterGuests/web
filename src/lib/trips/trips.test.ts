import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	formatClock,
	formatMoment,
	groupTrips,
	notificationPath,
	tripAction,
	tripCardPath,
	tripDestination
} from './trips.ts';

const booking = (
	status: 'requested' | 'confirmed' | 'completed' | 'cancelled',
	startsOn: string,
	endsOn: string,
	role: 'guest' | 'host' = 'guest'
) => ({ status, startsOn, endsOn, role });

void test('trips split into now, upcoming and past', () => {
	const staying = booking('confirmed', '2026-12-01', '2026-12-05');
	const later = booking('confirmed', '2026-12-20', '2026-12-22');
	const asked = booking('requested', '2026-12-02', '2026-12-04');
	const done = booking('completed', '2026-11-01', '2026-11-03');
	const dropped = booking('cancelled', '2027-01-01', '2027-01-03');
	const hosted = booking('confirmed', '2026-12-01', '2026-12-05', 'host');

	const groups = groupTrips([later, staying, asked, done, dropped, hosted], '2026-12-03');

	assert.deepEqual(groups.now, [staying]);
	assert.deepEqual(groups.upcoming, [asked, later]);
	assert.deepEqual(groups.past, [dropped, done]);
});

void test('a stay is still current on its checkout day', () => {
	const leaving = booking('confirmed', '2026-12-01', '2026-12-05');
	assert.deepEqual(groupTrips([leaving], '2026-12-05').now, [leaving]);
});

void test('each notification opens the screen that handles it', () => {
	const at = (kind: string) => notificationPath({ kind, bookingId: 'b1' });
	assert.equal(at('booking_requested'), '/hosting/requests');
	assert.equal(at('review_invite'), '/reviews/b1');
	assert.equal(at('review_published'), '/reviews/b1');
	assert.equal(at('check_in_open'), '/trips/b1');
});

void test('times read like a clock', () => {
	assert.equal(formatClock('00:05'), '12:05 AM');
	assert.equal(formatClock('12:00'), '12:00 PM');
	assert.equal(formatClock('16:30'), '4:30 PM');
	assert.equal(formatClock(''), '');
});

void test('a check-in time is shown in the listing time zone', () => {
	assert.match(formatMoment('2026-12-10T23:00:00Z', 'America/Phoenix'), /Dec 10.*4:00 PM/);
	assert.equal(formatMoment('', 'America/Phoenix'), '');
});

void test('team and pause notices open the right screen', () => {
	assert.equal(notificationPath({ kind: 'report_filed', bookingId: 'b1' }), '/admin/stay-reports');
	assert.equal(
		notificationPath({ kind: 'user_report_filed', bookingId: '' }),
		'/admin/user-reports'
	);
	const paused = { kind: 'listing_paused', bookingId: '' };
	assert.equal(notificationPath({ ...paused, role: 'team' }), '/admin/listings');
	assert.equal(notificationPath({ ...paused, role: 'host' }), '/hosting');
});

void test('payout news leads hosts to payouts and a photo retake to the checkout tasks', () => {
	const at = (kind: string) => notificationPath({ kind, bookingId: 'b1' });
	assert.equal(at('payout_sent'), '/hosting/payouts');
	assert.equal(at('payout_setup_needed'), '/hosting/payouts');
	assert.equal(at('payout_on_hold'), '/hosting/payouts');
	assert.equal(at('photo_retake'), '/trips/b1/tasks');
	assert.equal(at('photos_waiting'), '/hosting/reviews-waiting');
	assert.equal(at('cashback_paid'), '/trips/b1');
	assert.equal(at('cashback_earned'), '/trips/b1');
});

void test('ID notices lead to the ID check and the team to its queue', () => {
	const about = { bookingId: '' };
	assert.equal(notificationPath({ ...about, kind: 'id_expiring' }), '/verify');
	assert.equal(notificationPath({ ...about, kind: 'identity_in_review' }), '/verify');
	assert.equal(notificationPath({ ...about, kind: 'identity_review' }), '/admin/identity-reviews');
});

void test('a booked or finished trip opens its trip page and an unpaid one opens checkout', () => {
	assert.equal(tripDestination({ id: 'a', status: 'confirmed' }), '/trips/a');
	assert.equal(tripDestination({ id: 'b', status: 'cancelled' }), '/trips/b');
	assert.equal(tripDestination({ id: 'c', status: 'pending' }), '/book/c');
	assert.equal(tripDestination({ id: 'd', status: 'requested' }), '/book/d');
});

void test('a current or upcoming trip card opens the listing with that trip', () => {
	const card = (status: 'requested' | 'confirmed' | 'completed' | 'cancelled', endsOn: string) =>
		tripCardPath({ id: 'b1', listingId: 'l1', status, endsOn }, '2026-12-03');

	assert.equal(card('confirmed', '2026-12-03'), '/stays/l1?trip=b1');
	assert.equal(card('requested', '2026-12-20'), '/stays/l1?trip=b1');
	assert.equal(card('confirmed', '2026-12-02'), '/trips/b1');
	assert.equal(card('completed', '2026-11-03'), '/trips/b1');
	assert.equal(card('cancelled', '2027-01-03'), '/trips/b1');
});

void test('the listing trip panel leads to payment, the request or the trip', () => {
	assert.deepEqual(tripAction({ id: 'b1', status: 'pending' }), {
		label: 'Finish payment',
		path: '/book/b1'
	});
	assert.equal(tripAction({ id: 'b1', status: 'requested' }).label, 'View request');
	assert.equal(tripAction({ id: 'b1', status: 'confirmed' }).path, '/trips/b1');
});
