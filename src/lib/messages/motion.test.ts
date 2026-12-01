import assert from 'node:assert/strict';
import { test } from 'node:test';
import { closingDuration, glideDuration } from './motion.ts';

void test('a short message closes in step with its dissolve', () => {
	assert.equal(closingDuration(60, 640), 640);
});

void test('a tall message takes longer to close than its dissolve', () => {
	assert.ok(closingDuration(300, 640) > 800);
});

void test('closing time stops growing for a very tall message', () => {
	assert.equal(closingDuration(4000, 640), 960);
});

void test('the glide slows as the arriving message gets taller', () => {
	assert.ok(glideDuration(300) > glideDuration(60));
});

void test('the glide is capped for a very tall message', () => {
	assert.equal(glideDuration(4000), 560);
});
