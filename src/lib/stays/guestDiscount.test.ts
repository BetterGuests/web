import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	discountLabel,
	discountRow,
	discountsBody,
	discountsProblem,
	givenDiscount,
	parseDiscountTiers,
	parseGuestDiscounts,
	tierName
} from './guestDiscount.ts';

const dollars = (cents: number) => `$${cents / 100}`;

const response = {
	tiers: [
		{ tier: 'new', label: 'New guests', percent: 0 },
		{ tier: 'good', label: 'Good guests', percent: 5 },
		{ tier: 'great', label: 'Great guests', percent: 10 },
		{ tier: 'top', label: 'Top guests', percent: 15 }
	],
	max_percent: 20
};

void test('the server tiers are read in order with the maximum', () => {
	const { tiers, maxPercent } = parseDiscountTiers(response);
	assert.equal(maxPercent, 20);
	assert.deepEqual(
		tiers.map((entry) => [entry.tier, entry.label, entry.percent]),
		[
			['new', 'New guests', 0],
			['good', 'Good guests', 5],
			['great', 'Great guests', 10],
			['top', 'Top guests', 15]
		]
	);
});

void test('unknown tiers are dropped and order follows new to top', () => {
	const { tiers } = parseDiscountTiers({
		tiers: [
			{ tier: 'top', label: 'Top guests', percent: 9 },
			{ tier: 'mystery', label: 'Mystery', percent: 1 },
			{ tier: 'new', label: 'New guests', percent: 0 }
		]
	});
	assert.deepEqual(
		tiers.map((entry) => entry.tier),
		['new', 'top']
	);
});

void test('percents must be whole numbers within the maximum', () => {
	const problem = 'Enter whole numbers from 0 to 20.';
	assert.equal(discountsProblem(['0', '5', '10', '15'], 20), '');
	assert.equal(discountsProblem(['0', '5', '10', '21'], 20), problem);
	assert.equal(discountsProblem(['0', '2.5', '10', '15'], 20), problem);
	assert.equal(discountsProblem(['0', '', '10', '15'], 20), problem);
	assert.equal(discountsProblem(['0', '-1', '10', '15'], 20), problem);
});

void test('flat and out of order percents validate', () => {
	assert.equal(discountsProblem(['17', '17', '17', '17'], 20), '');
	assert.equal(discountsProblem(['0', '10', '5', '15'], 20), '');
	assert.equal(discountsProblem(['20', '0', '20', '0'], 20), '');
});

void test('the save body carries all four tiers as numbers', () => {
	const { tiers } = parseDiscountTiers(response);
	assert.deepEqual(discountsBody(tiers, ['0', ' 7 ', '10', '15']), {
		tiers: [
			{ tier: 'new', percent: 0 },
			{ tier: 'good', percent: 7 },
			{ tier: 'great', percent: 10 },
			{ tier: 'top', percent: 15 }
		]
	});
});

void test('a discount line names the guest tier and percent', () => {
	assert.equal(discountLabel('great', 10), 'Great guest discount (10%)');
	assert.equal(discountLabel('', 5), 'Guest discount (5%)');
	assert.equal(discountLabel(undefined, 5), 'Guest discount (5%)');
	const row = discountRow(
		{ guestTier: 'great', discountPercent: 10, discountCents: 4000 },
		dollars
	);
	assert.deepEqual(row, { label: 'Great guest discount (10%)', amount: '-$40' });
});

void test('no discount line without a discount', () => {
	assert.equal(discountRow({}, dollars), null);
	assert.equal(discountRow({ discountPercent: 0, discountCents: 0 }, dollars), null);
	assert.equal(givenDiscount({ discountPercent: 0, discountCents: 0 }, dollars), '');
});

void test('hosts see the discount given', () => {
	assert.equal(
		givenDiscount({ discountPercent: 10, discountCents: 4000 }, dollars),
		'10% off, $40'
	);
	assert.equal(tierName('top'), 'Top guest');
	assert.equal(tierName(''), '');
});

void test('a guest keeps only positive percents by listing id', () => {
	assert.deepEqual(parseGuestDiscounts({ discounts: { a: 10, b: 0, c: 'x' } }), { a: 10 });
});

void test('an unexpected guest discount answer holds nothing', () => {
	assert.deepEqual(parseGuestDiscounts(null), {});
	assert.deepEqual(parseGuestDiscounts({ discounts: [] }), {});
});
