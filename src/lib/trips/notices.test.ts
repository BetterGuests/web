import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bookingCancelledNotice, requestDecidedNotice } from './notices.ts';

void test('a cancellation with no refund promises no money', () => {
	assert.equal(bookingCancelledNotice('guest'), 'Booking cancelled.');
	assert.equal(bookingCancelledNotice('host'), 'Booking cancelled.');
});

void test('a refund is described from the side of whoever cancelled', () => {
	assert.equal(
		bookingCancelledNotice('guest', '$120'),
		'Booking cancelled. $120 is on its way back to your card.'
	);
	assert.equal(
		bookingCancelledNotice('host', '$120'),
		'Booking cancelled. Your guest gets $120 back.'
	);
});

void test('a decided request names the guest and the next step', () => {
	assert.equal(requestDecidedNotice('approve', 'Sam'), 'Approved. Sam can pay now.');
	assert.equal(
		requestDecidedNotice('decline', 'Sam'),
		'Denied. Sam was told and your dates are free again.'
	);
});
