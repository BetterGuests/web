import assert from 'node:assert/strict';
import { test } from 'node:test';
import { confirmedBookingId, wasJustCharged } from './chargedNotice.ts';

void test('only a confirmed booking update names a booking to check', () => {
	const data = { booking_id: 'b1', status: 'confirmed' };
	assert.equal(confirmedBookingId({ type: 'booking', data }), 'b1');
	assert.equal(confirmedBookingId({ type: 'booking', data: { ...data, status: 'pending' } }), '');
	assert.equal(confirmedBookingId({ type: 'message', data }), '');
	assert.equal(confirmedBookingId({ type: 'ready' }), '');
});

void test('the host and an unpaid booking never see a charge notice', () => {
	const paid = { role: 'guest', status: 'confirmed', paymentStatus: 'succeeded' };
	assert.equal(wasJustCharged(paid), true);
	assert.equal(wasJustCharged({ ...paid, role: 'host' }), false);
	assert.equal(wasJustCharged({ ...paid, paymentStatus: 'authorized' }), false);
	assert.equal(wasJustCharged({ ...paid, status: 'cancelled' }), false);
});
