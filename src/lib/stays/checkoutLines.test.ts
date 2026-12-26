import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatCheckoutCents, shownCheckoutQuote } from '#lib/stays/checkoutLines.ts';

const quote = {
	quoteId: 'q',
	bookingUrl: 'https://booking.hospitable.com/book/x',
	currency: 'USD',
	lines: [
		{ kind: 'stay', label: '3 nights', amountCents: 79380 },
		{ kind: 'fee', label: 'Cleaning fee', amountCents: 23000 },
		{ kind: 'fee', label: 'Service fee', amountCents: 0 },
		{ kind: 'discount', label: 'Weekly discount', amountCents: 4000 },
		{ kind: 'discount', label: 'Early bird', amountCents: -1050 },
		{ kind: 'tax', label: 'State lodging tax', amountCents: 11262 }
	],
	totalCents: 121322
} as const;

void test('amounts always show cents', () => {
	assert.equal(formatCheckoutCents(23000, 'USD'), '$230.00');
	assert.equal(formatCheckoutCents(121322, 'USD'), '$1,213.22');
	assert.equal(formatCheckoutCents(5, 'USD'), '$0.05');
});

void test('lines keep their order, drop zeros and show discounts as negative', () => {
	const shown = shownCheckoutQuote(quote);
	assert.deepEqual(
		shown.lines.map((line) => [line.label, line.amount]),
		[
			['3 nights', '$793.80'],
			['Cleaning fee', '$230.00'],
			['Weekly discount', '-$40.00'],
			['Early bird', '-$10.50'],
			['State lodging tax', '$112.62']
		]
	);
	assert.equal(new Set(shown.lines.map((line) => line.key)).size, shown.lines.length);
});

void test('the total names its currency', () => {
	const shown = shownCheckoutQuote(quote);
	assert.equal(shown.totalLabel, 'Total USD');
	assert.equal(shown.total, '$1,213.22');
	assert.equal(shownCheckoutQuote({ ...quote, currency: 'EUR' }).totalLabel, 'Total EUR');
});
