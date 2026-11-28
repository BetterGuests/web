import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cashbackDeliveryNote, cashbackUndelivered } from './refunds.ts';

void test('cash back is not called delivered until Stripe confirms it', () => {
	assert.equal(cashbackUndelivered({ cashbackRefund: 'pending' }), true);
	assert.equal(cashbackUndelivered({ cashbackRefund: 'failed' }), true);
	assert.equal(cashbackUndelivered({ cashbackRefund: 'succeeded' }), false);
	assert.equal(cashbackUndelivered({ cashbackRefund: 'returned' }), false);
	assert.equal(cashbackUndelivered({}), false);
});

void test('the guest is told when cash back is on the way or did not arrive', () => {
	assert.match(cashbackDeliveryNote({ cashbackRefund: 'failed' }), /did not reach/);
	assert.match(
		cashbackDeliveryNote({ cashbackRefund: 'pending', settlement: 'settled' }),
		/being sent/
	);
	assert.equal(cashbackDeliveryNote({ cashbackRefund: 'pending', settlement: 'processing' }), '');
	assert.equal(cashbackDeliveryNote({ cashbackRefund: 'succeeded', settlement: 'settled' }), '');
});
