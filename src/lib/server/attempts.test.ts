import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAttemptLimiter } from './attempts.ts';

void test('refuses attempts past the limit within the window', () => {
	let clock = 0;
	const limiter = createAttemptLimiter(3, 1000, () => clock);
	assert.equal(limiter.allow('1.2.3.4'), true);
	assert.equal(limiter.allow('1.2.3.4'), true);
	assert.equal(limiter.allow('1.2.3.4'), true);
	assert.equal(limiter.allow('1.2.3.4'), false);
	clock = 500;
	assert.equal(limiter.allow('1.2.3.4'), false);
});

void test('allows attempts again once the window has passed', () => {
	let clock = 0;
	const limiter = createAttemptLimiter(2, 1000, () => clock);
	limiter.allow('a');
	limiter.allow('a');
	assert.equal(limiter.allow('a'), false);
	clock = 1000;
	assert.equal(limiter.allow('a'), true);
});

void test('counts each visitor separately', () => {
	const limiter = createAttemptLimiter(1, 1000, () => 0);
	assert.equal(limiter.allow('a'), true);
	assert.equal(limiter.allow('a'), false);
	assert.equal(limiter.allow('b'), true);
});
