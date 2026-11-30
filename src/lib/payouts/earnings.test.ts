import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumEarnings, viewCents, viewSeries, type MonthEarned } from './earnings.ts';

const month = (name: string, fee: number, cashback: number, earned: number): MonthEarned => ({
	month: name,
	revenueCents: fee + cashback + earned,
	feeCents: fee,
	cashbackCents: cashback,
	earnedCents: earned
});

const months = [month('2026-10', 100, 200, 700), month('2026-11', 10, 20, 70)];

void test('totals add every month together', () => {
	assert.deepEqual(sumEarnings(months), {
		revenueCents: 1100,
		feeCents: 110,
		cashbackCents: 220,
		earnedCents: 770
	});
});

void test('gross is revenue and net is what is left after the fee and cash back', () => {
	assert.equal(viewCents(sumEarnings(months), 'gross'), 1100);
	assert.equal(viewCents(sumEarnings(months), 'net'), 770);
});

void test('each tab draws its own line, month by month', () => {
	assert.deepEqual(viewSeries(months, 'gross'), [
		{ month: '2026-10', cents: 1000 },
		{ month: '2026-11', cents: 100 }
	]);
	assert.deepEqual(viewSeries(months, 'net'), [
		{ month: '2026-10', cents: 700 },
		{ month: '2026-11', cents: 70 }
	]);
});
