import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardExpiry, cardLabel } from './card.ts';

const visa = { brand: 'visa', last4: '4242', expMonth: 4, expYear: 2031 };

void test('names a known card brand and its last four digits', () => {
	assert.equal(cardLabel(visa), 'Visa ending 4242');
});

void test('falls back to a plain card label for an unknown brand', () => {
	assert.equal(cardLabel({ ...visa, brand: 'other' }), 'Card ending 4242');
});

void test('shows the expiry as month and two-digit year', () => {
	assert.equal(cardExpiry(visa), '04/31');
});
