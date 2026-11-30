import assert from 'node:assert/strict';
import { test } from 'node:test';
import { safetyFacts } from './safety.ts';

void test('lists only the safety items the listing has', () => {
	assert.deepEqual(safetyFacts(['Wifi', 'First aid kit', 'Smoke detector']), [
		'Smoke alarm',
		'First aid kit'
	]);
});

void test('claims nothing when the listing has no safety items', () => {
	assert.deepEqual(safetyFacts(['Wifi']), []);
});
