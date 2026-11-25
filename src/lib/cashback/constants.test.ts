import assert from 'node:assert/strict';
import test from 'node:test';
import { maxBackFor } from './constants.ts';

void test('the full amount shows before dates are picked', () => {
	assert.equal(maxBackFor(0), 150);
});

void test('a long enough stay shows the full amount', () => {
	assert.equal(maxBackFor(600), 150);
	assert.equal(maxBackFor(2400), 150);
});

void test('a cheaper stay shows what it can really earn', () => {
	assert.equal(maxBackFor(200), 50);
	assert.equal(maxBackFor(100.03), 25);
	assert.equal(maxBackFor(101), 25.25);
});
