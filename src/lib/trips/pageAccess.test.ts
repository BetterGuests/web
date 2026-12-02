import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isCalledOff, leaveIdCheckTo, showsCheckout, verifiedReturnPath } from './pageAccess.ts';
import type { StayPhase } from './types.ts';

const guest = (phase: StayPhase) => ({ role: 'guest' as const, phase });

void test('checkout shows while a guest is staying or has just left', () => {
	for (const phase of ['check_in_open', 'checked_in', 'checked_out'] as const) {
		assert.equal(showsCheckout(guest(phase), null), true);
	}
});

void test('checkout is closed before arrival, after cancelling and for the host', () => {
	for (const phase of [
		'awaiting_confirmation',
		'upcoming',
		'arrival_ready',
		'cancelled'
	] as const) {
		assert.equal(showsCheckout(guest(phase), null), false);
	}
	assert.equal(showsCheckout({ role: 'host', phase: 'checked_in' }, null), false);
});

void test('a finished stay stays open while the guest still owes a review', () => {
	assert.equal(showsCheckout(guest('completed'), { canReview: true }), true);
	assert.equal(showsCheckout(guest('completed'), { canReview: false }), false);
});

void test('a finished stay stays open when the review could not be loaded', () => {
	assert.equal(showsCheckout(guest('completed'), null), true);
});

void test('only cancelled and declined bookings are called off', () => {
	assert.equal(isCalledOff('cancelled'), true);
	assert.equal(isCalledOff('declined'), true);
	assert.equal(isCalledOff('confirmed'), false);
	assert.equal(isCalledOff('completed'), false);
});

void test('a verified person goes on to where they were headed', () => {
	assert.equal(
		verifiedReturnPath({ verified: true, status: 'completed' }, '/trips/b1/checkout'),
		'/trips/b1/checkout'
	);
});

void test('nobody is sent on before the ID check counts', () => {
	assert.equal(verifiedReturnPath({ verified: false, status: 'completed' }, '/trips'), null);
	assert.equal(verifiedReturnPath({ verified: true, status: 'needs_review' }, '/trips'), null);
	assert.equal(verifiedReturnPath({ verified: true, status: 'completed' }, null), null);
});

void test('the ID check never sends people back to itself', () => {
	for (const next of ['/verify', '/verify?next=%2Ftrips', '/verify/id', '/verify#top']) {
		assert.equal(leaveIdCheckTo(next), null);
	}
	assert.equal(leaveIdCheckTo('/verify-help'), '/verify-help');
});
