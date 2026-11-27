import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isShownOnStayPage, tripReceipt } from './receipt.ts';

const trip = (
	status: 'requested' | 'declined' | 'pending' | 'confirmed' | 'cancelled' | 'completed',
	paymentStatus: string
) => ({ status, paymentStatus });

void test('a held request is not shown as paid', () => {
	const receipt = tripReceipt(trip('requested', 'authorized'));
	assert.equal(receipt.status, 'Waiting for the host');
	assert.equal(receipt.totalLabel, 'Total on hold');
	assert.equal(receipt.canCancelRequest, true);
});

void test('a confirmed and captured booking reads as paid', () => {
	const receipt = tripReceipt(trip('confirmed', 'succeeded'));
	assert.equal(receipt.totalLabel, 'Total paid');
	assert.equal(receipt.canCancelRequest, false);
});

void test('a confirmed booking without a captured payment does not claim paid', () => {
	assert.equal(tripReceipt(trip('confirmed', '')).totalLabel, 'Total');
});

void test('an approved request being charged asks for nothing again', () => {
	const receipt = tripReceipt(trip('pending', 'authorized'));
	assert.equal(receipt.status, 'Confirming payment');
	assert.equal(receipt.next, 'trips');
});

void test('an unpaid booking asks the guest to pay', () => {
	assert.equal(tripReceipt(trip('pending', 'pending')).next, 'pay');
});

void test('declined and cancelled requests offer other dates', () => {
	assert.equal(tripReceipt(trip('declined', 'canceled')).next, 'rebook');
	assert.equal(tripReceipt(trip('cancelled', 'canceled')).next, 'rebook');
});

void test('the stay page shows a finished request until its dates pass', () => {
	const ending = (status: 'declined' | 'completed' | 'requested', endsOn: string) =>
		isShownOnStayPage({ status, endsOn }, '2026-11-27');
	assert.equal(ending('declined', '2026-11-30'), true);
	assert.equal(ending('requested', '2026-11-26'), false);
	assert.equal(ending('completed', '2026-11-30'), false);
});
