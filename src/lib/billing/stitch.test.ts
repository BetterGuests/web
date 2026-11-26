import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pocketStitchPath } from './stitch.ts';

const shape = { width: 380, height: 180, notchHalfWidth: 106.4, notchDepth: 40 };

void test('the thread dips under the cut-out by the same margin it keeps from every edge', () => {
	const path = pocketStitchPath(shape);

	assert.match(path, /A 116\.4 50 0 0 0 /);
	assert.match(path, /^M 18 10 /);
	assert.ok(path.endsWith('Z'));
});

void test('the thread is mirrored around the middle of the pocket', () => {
	const found = /H ([\d.]+) A [\d.]+ [\d.]+ 0 0 0 ([\d.]+) 10/.exec(pocketStitchPath(shape));
	assert.ok(found);

	const [, start, end] = found;
	assert.ok(Math.abs(Number(start) + Number(end) - shape.width) < 0.001);
});
