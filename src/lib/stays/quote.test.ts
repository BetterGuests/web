import assert from 'node:assert/strict';
import test from 'node:test';
import { parseQuote, quotedLine, stayLine, tooShortFor } from './quote.ts';

const dollars = (cents: number) => `$${cents / 100}`;

const quote = (prices: number[], minimum = 1) =>
	parseQuote({
		nights: prices.map((price_cents) => ({ price_cents })),
		stay_cents: prices.reduce((sum, price) => sum + price, 0),
		total_cents: prices.reduce((sum, price) => sum + price, 0),
		minimum_nights: minimum
	});

void test('nights at one price are shown as a multiplication', () => {
	assert.equal(quotedLine(quote([20000, 20000]), dollars), '$200 × 2 nights');
	assert.equal(stayLine(20000, 20000, 1, dollars), '$200 × 1 night');
});

void test('nights at different prices are only counted', () => {
	assert.equal(quotedLine(quote([20000, 35000, 20000]), dollars), '3 nights');
	assert.equal(quotedLine(quote([10000, 30000, 20000]), dollars), '3 nights');
	assert.equal(stayLine(20000, 75000, 3, dollars), '3 nights');
});

void test('a date with a longer minimum stay is explained', () => {
	assert.equal(tooShortFor(quote([20000, 20000], 3), 2), 'This stay needs at least 3 nights.');
	assert.equal(tooShortFor(quote([20000, 20000, 20000], 3), 3), '');
	assert.equal(tooShortFor(null, 2), '');
});

void test('a discounted quote keeps the before-discount nights for the stay line', () => {
	const discounted = parseQuote({
		nights: [{ price_cents: 20000 }, { price_cents: 20000 }],
		stay_cents: 36000,
		stay_before_discount_cents: 40000,
		guest_tier: 'great',
		discount_percent: 10,
		discount_cents: 4000,
		total_cents: 36000
	});
	assert.equal(quotedLine(discounted, dollars), '$200 × 2 nights');
	assert.equal(discounted.stayBeforeDiscountCents, 40000);
	assert.equal(discounted.guestTier, 'great');
	assert.equal(discounted.discountCents, 4000);
});

void test('a quote without discount fields falls back to the stay total', () => {
	const plain = quote([20000, 20000]);
	assert.equal(plain.stayBeforeDiscountCents, 40000);
	assert.equal(plain.discountPercent, 0);
	assert.equal(plain.guestTier, undefined);
});

void test('a place takes payment here only when the server says so', () => {
	assert.equal(parseQuote({ total_cents: 40_000 }).paysHere, false);
	assert.equal(parseQuote({ total_cents: 40_000, pays_here: true }).paysHere, true);
	assert.equal(parseQuote({ total_cents: 40_000 }).directCheckout, false);
	assert.equal(parseQuote({ total_cents: 40_000, direct_checkout: true }).directCheckout, true);
});
