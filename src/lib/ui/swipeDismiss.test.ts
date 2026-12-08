import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dismisses } from './swipeDismiss.ts';

void test('a long drag or a quick flick dismisses, a small slow one does not', () => {
	assert.equal(dismisses(120, 0), true);
	assert.equal(dismisses(40, 0.8), true);
	assert.equal(dismisses(40, 0.1), false);
	assert.equal(dismisses(10, 2), false);
});
