import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BookingStatus } from '#lib/api/bookings.ts';
import { bookingStep, isConfirmingPayment } from './bookingStep.ts';

const booking = (status: BookingStatus, paymentStatus = '') => ({
	status,
	paymentStatus,
	role: 'guest' as const
});

void test('an approved stay with a card on hold waits instead of asking to pay again', () => {
	for (const paymentStatus of ['authorized', 'succeeded']) {
		assert.equal(isConfirmingPayment(booking('pending', paymentStatus)), true);
		assert.equal(bookingStep(booking('pending', paymentStatus)), 'awaiting');
	}
});

void test('an approved stay without a live payment asks the guest to pay', () => {
	for (const paymentStatus of ['', 'pending', 'failed', 'canceled']) {
		assert.equal(isConfirmingPayment(booking('pending', paymentStatus)), false);
		assert.equal(bookingStep(booking('pending', paymentStatus)), 'pay');
	}
});

void test('only an approved stay can be confirming a payment', () => {
	assert.equal(isConfirmingPayment(booking('requested', 'authorized')), false);
});

void test('open and declined requests stay on the waiting page', () => {
	assert.equal(bookingStep(booking('requested', 'authorized')), 'awaiting');
	assert.equal(bookingStep(booking('declined')), 'awaiting');
});

void test('settled bookings open the trip', () => {
	for (const status of ['confirmed', 'completed', 'cancelled'] as const) {
		assert.equal(bookingStep(booking(status, 'succeeded')), 'trip');
	}
});

void test('a host is sent to their reservation', () => {
	assert.equal(bookingStep({ ...booking('pending'), role: 'host' }), 'reservation');
});
