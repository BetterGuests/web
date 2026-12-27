import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	feeLine,
	priceLines,
	proofLines,
	question,
	toCleaningCents,
	toSiteBookings,
	toTeamBookings
} from '#lib/stays/siteBookings.ts';

const reply = (more: Record<string, unknown> = {}) => ({
	id: 's1',
	listing_title: 'Red Rock House',
	starts_on: '2026-12-20',
	ends_on: '2026-12-22',
	status: 'booked',
	total_cents: 107_610,
	cleaning_cents: 15_000,
	fee_cents: 9_261,
	fee_status: 'charged',
	sent_at: '2026-12-01T10:00:00Z',
	reserved_at: '2026-12-01T11:00:00Z',
	matched_by: 'email',
	host_agreed: false,
	confirmation_code: 'DIR-7',
	pms_reservation_id: 'HOST-7',
	dispute: null,
	...more
});

const money = (cents: number) => `$${cents / 100}`;

const booking = (more?: Record<string, unknown>) => {
	const [found] = toSiteBookings({ guests_sent: 1, bookings: [reply(more)], sent: [] }).bookings;
	assert.ok(found);
	return found;
};

void test('the fee line says what happened to the fee', () => {
	const line = (more?: Record<string, unknown>) => feeLine(booking(more), '$88.05');
	assert.equal(line(), '$88.05');
	assert.equal(line({ fee_status: 'failed' }), '$88.05, your card did not work');
	assert.equal(line({ status: 'cancelled', fee_status: 'reversed' }), 'Given back');
	assert.equal(line({ status: 'cancelled', fee_status: null }), 'No fee');
	assert.equal(line({ status: 'denied', fee_status: null }), 'No fee');
	assert.equal(line({ status: 'denied', fee_status: 'reversed' }), 'Given back');
	assert.equal(line({ dispute: 'open' }), '$88.05, we are checking this');
	assert.equal(feeLine(booking(), undefined), 'Waiting for the cleaning fee');
	assert.equal(feeLine(booking({ total_cents: null }), undefined), 'Waiting for the price');
});

void test('the proof shows both times, what matched and both booking numbers', () => {
	const labels = proofLines(booking()).map(({ label }) => label);
	assert.deepEqual(labels, [
		'We sent the guest',
		'They booked',
		'What matched',
		'Confirmation code',
		'Booking number'
	]);
	const bare = booking({ reserved_at: null, confirmation_code: null, pms_reservation_id: null });
	assert.equal(proofLines(bare).length, 2);
	const agreed = proofLines(booking({ matched_by: 'name', host_agreed: true }));
	assert.equal(agreed[2]?.value, 'Name and dates, and the host said yes');
});

void test('the question says what looked the same', () => {
	assert.match(question(booking({ matched_by: 'name' })), /same name/);
	assert.match(question(booking()), /same email/);
});

void test('an unknown status is an error, not a guess', () => {
	assert.throws(() => booking({ status: 'lost' }));
});

void test('the price shows the stay without the cleaning fee', () => {
	assert.deepEqual(priceLines(booking(), money), [
		{ label: 'Stay price', value: '$926.1' },
		{ label: 'Cleaning fee', value: '$150' },
		{ label: 'Guest paid', value: '$1076.1' }
	]);
	assert.deepEqual(priceLines(booking({ cleaning_cents: null }), money), [
		{ label: 'Guest paid', value: '$1076.1' },
		{ label: 'Cleaning fee', value: 'Not known' }
	]);
	assert.deepEqual(priceLines(booking({ total_cents: null, cleaning_cents: null }), money), []);
});

void test('a typed cleaning fee must be money below the total', () => {
	assert.equal(toCleaningCents('150', 107_610), 15_000);
	assert.equal(toCleaningCents(' $150.55 ', 107_610), 15_055);
	assert.equal(toCleaningCents('0', 107_610), 0);
	for (const wrong of ['', '-5', 'abc', '1.234', '1,000', '1076.10', '2000']) {
		assert.equal(toCleaningCents(wrong, 107_610), undefined, wrong);
	}
});

void test('disputes carry the reason the host gave', () => {
	const found = toTeamBookings({
		disputes: [reply({ reason: 'Not yours', own: true })],
		without_cleaning: [reply({ own: false })]
	});
	assert.equal(found.withoutCleaning[0]?.totalCents, 107_610);
	const [dispute] = found.disputes;
	assert.ok(dispute);
	assert.equal(dispute.reason, 'Not yours');
	assert.equal(dispute.own, true);
});
