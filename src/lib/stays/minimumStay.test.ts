import assert from 'node:assert/strict';
import { test } from 'node:test';
import { minimumNights } from './minimumStay.ts';

void test('an empty minimum stay means one night', () => {
	assert.equal(minimumNights('  '), 1);
});

void test('a minimum stay is a whole number of nights that can be booked', () => {
	assert.deepEqual(['1', ' 3 ', '90'].map(minimumNights), [1, 3, 90]);
	assert.deepEqual(['0', '91', '2.5', '-1', 'two'].map(minimumNights), [
		null,
		null,
		null,
		null,
		null
	]);
});
