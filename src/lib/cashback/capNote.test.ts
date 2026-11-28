import assert from 'node:assert/strict';
import { test } from 'node:test';
import { capNote, maxBackFor } from './constants.ts';

void test('a short stay says why the bundles add up to more than the limit', () => {
	const note = capNote(150, maxBackFor(400, 150));
	assert.equal(
		note,
		'Bundles add up to $150. For this stay you can get $100 back, 25% of what you pay.'
	);
});

void test('no note when every bundle can be earned', () => {
	assert.equal(capNote(150, maxBackFor(800, 150)), '');
	assert.equal(capNote(150, maxBackFor(0, 150)), '');
});
