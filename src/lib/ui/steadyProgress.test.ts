import assert from 'node:assert/strict';
import { test } from 'node:test';
import { steadyShare } from './steadyProgress.ts';

void test('the bar keeps moving inside a step but never claims the step is done', () => {
	let shown = 0;
	for (let tick = 0; tick < 1000; tick += 1) {
		const next = steadyShare(shown, 1, 4, 0.25);
		assert.ok(next >= shown);
		shown = next;
	}
	assert.ok(shown > 0.4 && shown < 0.5);
});

void test('the bar jumps to finished work, never goes back, and fills at the end', () => {
	assert.ok(steadyShare(0.1, 2, 4, 0) === 0.5);
	assert.equal(steadyShare(0.6, 1, 4, 5), 0.6);
	assert.equal(steadyShare(0.2, 4, 4, 0), 1);
	assert.equal(steadyShare(0, 0, 0, 1), 0);
});
