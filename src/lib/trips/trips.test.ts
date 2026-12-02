import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatClock, formatMoment, groupTrips, notificationPath, tripCardPath } from './trips.ts';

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
	assert.deepEqual(groups.past, [done]);
	assert.deepEqual(groups.cancelled, [dropped]);
});

void test('cancelled trips are kept apart, latest arrival first, whatever their dates', () => {
	const calledOffAhead = booking('cancelled', '2027-01-01', '2027-01-03');
	const calledOffBefore = booking('cancelled', '2026-11-01', '2026-11-03');

	const hosted = booking('cancelled', '2027-02-01', '2027-02-03', 'host');

	const groups = groupTrips([calledOffBefore, hosted, calledOffAhead], '2026-12-03');

	assert.deepEqual(groups, {
		now: [],
		upcoming: [],
		past: [],
		cancelled: [calledOffAhead, calledOffBefore]
	});
});

void test('a stay is still current on its checkout day', () => {
	const leaving = booking('confirmed', '2026-12-01', '2026-12-05');
	assert.deepEqual(groupTrips([leaving], '2026-12-05').now, [leaving]);
});

void test('each notification opens the screen that handles it', () => {
	const at = (kind: string) => notificationPath({ kind, bookingId: 'b1' });
	assert.equal(at('booking_requested'), '/hosting/reservations/b1');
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
	for (const kind of ['payment_disputed', 'refund_failed', 'refund_outside_app']) {
		assert.equal(notificationPath({ kind, bookingId: 'b1' }), '/admin/payouts');
	}
	const paused = { kind: 'listing_paused', bookingId: '' };
	assert.equal(notificationPath({ ...paused, role: 'team' }), '/admin/listings');
	assert.equal(notificationPath({ ...paused, role: 'host' }), '/hosting');
});

void test('payout news leads hosts to payouts and a photo retake to the checkout photos', () => {
	const at = (kind: string) => notificationPath({ kind, bookingId: 'b1' });
	assert.equal(at('payout_sent'), '/hosting/payouts');
	assert.equal(at('payout_setup_needed'), '/hosting/payouts');
	assert.equal(at('payout_on_hold'), '/hosting/payouts');
	assert.equal(at('photo_retake'), '/trips/b1/checkout?from=photos');
	assert.equal(at('photos_waiting'), '/hosting/reviews-waiting');
	assert.equal(at('cashback_paid'), '/trips/b1');
	assert.equal(at('cashback_earned'), '/trips/b1');
});

void test('ID notices lead to the ID check and the team to its queue', () => {
	const about = { bookingId: '' };
	assert.equal(notificationPath({ ...about, kind: 'id_expiring' }), '/verify');
	assert.equal(notificationPath({ ...about, kind: 'identity_in_review' }), '/verify');
	assert.equal(notificationPath({ ...about, kind: 'identity_review' }), '/admin/identity');
});

void test('every trip card opens its own trip page', () => {
	assert.equal(tripCardPath({ id: 'b1' }), '/trips/b1');
});
