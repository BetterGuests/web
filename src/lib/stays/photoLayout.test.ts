import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isWidePhoto } from './photoLayout.ts';

const layout = (count: number) =>
	Array.from({ length: count }, (_, index) => (isWidePhoto(index, count) ? 'wide' : 'half'));

void test('repeats one wide photo then a pair', () => {
	assert.deepEqual(layout(6), ['wide', 'half', 'half', 'wide', 'half', 'half']);
});

void test('widens a photo left without a partner', () => {
	assert.deepEqual(layout(2), ['wide', 'wide']);
	assert.deepEqual(layout(5), ['wide', 'half', 'half', 'wide', 'wide']);
});

void test('keeps a single photo wide', () => {
	assert.deepEqual(layout(1), ['wide']);
});
