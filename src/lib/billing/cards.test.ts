import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	addressLines,
	brandName,
	expiryLabel,
	isExpired,
	parseSavedCards,
	parseWallet
} from './cards.ts';

const emptyBilling = {
	name: '',
	line1: '',
	line2: '',
	city: '',
	state: '',
	postalCode: '',
	country: ''
};

void test('saved cards are read from the server shape and entries without an id are dropped', () => {
	const cards = parseSavedCards({
		cards: [
			{
				id: 'pm_1',
				brand: 'visa',
				last4: '4242',
				exp_month: 4,
				exp_year: 2030,
				billing: { postal_code: '84101' }
			},
			{ brand: 'visa' }
		]
	});

	const [first, ...rest] = cards;
	assert.ok(first);
	assert.equal(rest.length, 0);
	assert.equal(first.billing.postalCode, '84101');
	assert.equal(expiryLabel(first), '04/30');
});

void test('a card stays valid through the last day of its expiry month', () => {
	const card = { expMonth: 12, expYear: 2026 };

	assert.equal(isExpired(card, new Date(2026, 11, 31, 23, 59)), false);
	assert.equal(isExpired(card, new Date(2027, 0, 1)), true);
});

void test('an unknown brand is called a card', () => {
	assert.equal(brandName('something_new'), 'Card');
});

void test('billing with only a postal code and country shows no stray punctuation', () => {
	const lines = addressLines({ ...emptyBilling, postalCode: '84101', country: 'US' });

	assert.deepEqual(lines, ['84101', 'United States']);
});

void test('missing billing details give no address lines', () => {
	assert.deepEqual(addressLines(emptyBilling), []);
});

void test('card art is only accepted over https', () => {
	const { cards, artAvailable } = parseWallet({
		art_available: true,
		cards: [
			{ id: 'pm_1', art_url: 'https://art.example/card.png' },
			{ id: 'pm_2', art_url: 'javascript:alert(1)' }
		]
	});

	assert.equal(artAvailable, true);
	assert.deepEqual(
		cards.map((card) => card.artUrl),
		['https://art.example/card.png', '']
	);
});

void test('a guest card style is read with the card', () => {
	const [card] = parseSavedCards({
		cards: [{ id: 'pm_1', bank_name: 'First Mountain', color: 'forest' }]
	});

	assert.partialDeepStrictEqual(card, { bankName: 'First Mountain', color: 'forest' });
});
