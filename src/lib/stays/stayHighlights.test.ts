import assert from 'node:assert/strict';
import { test } from 'node:test';
import { amenityHighlights } from './stayHighlights.ts';

void test('keeps only amenities the stay lists, three at most', () => {
	const keys = amenityHighlights(['Pool', 'Wifi', 'Free parking', 'Self check-in']).map(
		(item) => item.key
	);
	assert.deepEqual(keys, ['parking', 'selfCheckin', 'wifi']);
});

void test('is empty when nothing matches', () => {
	assert.deepEqual(amenityHighlights(['Hair dryer']), []);
});
