import assert from 'node:assert/strict';
import test from 'node:test';
import { cleaningFeeCents, moneyBackName, shareWords } from './cleaningFee.ts';

void test('an empty or zero cleaning fee means none', () => {
	assert.equal(cleaningFeeCents(''), 0);
	assert.equal(cleaningFeeCents('0'), 0);
});

void test('a cleaning fee is read as whole cents inside the allowed range', () => {
	assert.equal(cleaningFeeCents('$45.50'), 4550);
	assert.equal(cleaningFeeCents('5'), 500);
	assert.equal(cleaningFeeCents('1,000'), 100000);
	assert.equal(cleaningFeeCents('4.99'), null);
	assert.equal(cleaningFeeCents('1000.01'), null);
	assert.equal(cleaningFeeCents('-20'), null);
	assert.equal(cleaningFeeCents('ten'), null);
});

void test('an uneven split is described as approximate', () => {
	assert.equal(shareWords(7000, 7), '$10 a chore');
	assert.equal(shareWords(6000, 7), 'about $8.57 a chore');
	assert.equal(shareWords(6000, 0), '');
});

void test('money back is named after what the guest paid', () => {
	assert.equal(moneyBackName(60), 'Cleaning fee back');
	assert.equal(moneyBackName(0), 'Cash back');
});
