import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardExpiry, cardLabel, isCardRefusal, needsNewCard } from './card.ts';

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

void test('asks for a card when none is saved or the saved one did not go through', () => {
	assert.equal(needsNewCard({ hasCard: false, onHold: false }), true);
	assert.equal(needsNewCard({ hasCard: true, onHold: true }), true);
	assert.equal(needsNewCard({ hasCard: true, onHold: false }), false);
});

void test('knows when publishing was refused because of the card', () => {
	assert.equal(isCardRefusal({ status: 403, code: 'card_required' }), true);
	assert.equal(isCardRefusal({ status: 403, code: 'card_declined' }), true);
	assert.equal(isCardRefusal({ status: 403, code: '' }), false);
	assert.equal(isCardRefusal(null), false);
});
