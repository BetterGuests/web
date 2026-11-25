import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stepAmount } from '#lib/stays/stepper.ts';

const BATHS = { min: 0.5, max: 50, step: 0.5 };
const GUESTS = { min: 1, max: 50, step: 1 };

void test('counts up and down by one step', () => {
	assert.equal(stepAmount('2', 1, GUESTS), '3');
	assert.equal(stepAmount('1.5', -1, BATHS), '1');
});

void test('stops at both limits', () => {
	assert.equal(stepAmount('1', -1, GUESTS), '1');
	assert.equal(stepAmount('50', 1, GUESTS), '50');
});

void test('a restored draft with a bad value lands on the lowest amount', () => {
	assert.equal(stepAmount('', 1, GUESTS), '1');
	assert.equal(stepAmount('lots', -1, BATHS), '0.5');
});

void test('a value between steps snaps to the next one in that direction', () => {
	assert.equal(stepAmount('1.2', 1, BATHS), '1.5');
	assert.equal(stepAmount('1.2', -1, BATHS), '1');
});
