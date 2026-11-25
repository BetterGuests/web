import assert from 'node:assert/strict';
import { test } from 'node:test';
import { refundCentsFrom } from './cancellation.ts';

void test('a typed refund becomes whole cents', () => {
	assert.equal(refundCentsFrom('0', 40000), 0);
	assert.equal(refundCentsFrom(' 19.99 ', 40000), 1999);
	assert.equal(refundCentsFrom('400', 40000), 40000);
});

void test('a refund the guest never paid, or unreadable text, is refused', () => {
	for (const typed of ['400.01', '-5', '12.345', 'ten', '', '1e3']) {
		assert.equal(refundCentsFrom(typed, 40000), null, typed);
	}
});
