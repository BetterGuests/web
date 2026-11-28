import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BookingStatus } from '#lib/api/bookings.ts';
import { isConfirmingPayment } from './bookingStep.ts';

const booking = (status: BookingStatus, paymentStatus = '') => ({ status, paymentStatus });

void test('an approved stay with a card on hold is confirming its payment', () => {
	for (const paymentStatus of ['authorized', 'succeeded']) {
		assert.equal(isConfirmingPayment(booking('pending', paymentStatus)), true);
	}
});

void test('an approved stay without a live payment still needs one', () => {
	for (const paymentStatus of ['', 'pending', 'failed', 'canceled']) {
		assert.equal(isConfirmingPayment(booking('pending', paymentStatus)), false);
	}
});

void test('only an approved stay can be confirming a payment', () => {
	assert.equal(isConfirmingPayment(booking('requested', 'authorized')), false);
});
