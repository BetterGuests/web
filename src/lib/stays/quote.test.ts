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
