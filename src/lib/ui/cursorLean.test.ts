import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leanToward } from './cursorLean.ts';

const box = { left: 100, top: 100, width: 100, height: 100 };

void test('a cursor on the centre leaves the house upright', () => {
	assert.deepEqual(leanToward({ x: 150, y: 150 }, box, 300), { x: 0, y: 0 });
});

void test('a faraway cursor never leans the house past its limit', () => {
	assert.deepEqual(leanToward({ x: 5000, y: -5000 }, box, 300), { x: 1, y: -1 });
});
