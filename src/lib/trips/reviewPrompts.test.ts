import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reviewPrompts } from './reviewPrompts.ts';

void test('happy ratings get happy prompts', () => {
	assert.ok(reviewPrompts('guest', 5).includes('Easy check-in.'));
	assert.ok(reviewPrompts('host', 4).includes('Welcome back any time.'));
});

void test('low ratings get prompts that name the problem', () => {
	assert.ok(reviewPrompts('guest', 2).includes('It needed a better clean.'));
	assert.ok(reviewPrompts('host', 3).includes('Left a mess behind.'));
});
