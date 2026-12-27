import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	USE_DEFAULT,
	cardExpiry,
	cardForListing,
	cardLabel,
	isCardRefusal,
	isExpired,
	listingCardOptions,
	listingsPaidWith,
	needsNewCard
} from './card.ts';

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

const main = { ...visa, id: 'a', isDefault: true };
const spare = { ...visa, id: 'b', brand: 'amex', last4: '0005', isDefault: false };

void test('a card works until its expiry month ends', () => {
	assert.equal(isExpired(visa, new Date(2031, 3, 30)), false);
	assert.equal(isExpired(visa, new Date(2031, 4, 1)), true);
});

void test('a listing can use the default card or any saved one', () => {
	assert.deepEqual(listingCardOptions([main, spare]), [
		{ value: USE_DEFAULT, label: 'Default (Visa ending 4242)' },
		{ value: 'a', label: 'Visa ending 4242, 04/31' },
		{ value: 'b', label: 'American Express ending 0005, 04/31' }
	]);
});

void test('a listing pays with its own card, or the default one', () => {
	const billing = { card: visa, cards: [main, spare], listingCards: { cabin: 'b', loft: 'gone' } };
	assert.equal(cardForListing(billing, 'cabin'), spare);
	assert.equal(cardForListing(billing, 'loft'), visa);
	assert.equal(cardForListing(billing, 'house'), visa);
	assert.equal(listingsPaidWith(billing.listingCards, 'b'), 1);
});
