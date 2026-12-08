import assert from 'node:assert/strict';
import test from 'node:test';
import { movedTo, photoBadge, sameOrder } from './photoOrder.ts';

void test('dragging a photo to the front makes it the cover and shifts the rest', () => {
	assert.deepEqual(movedTo(['a', 'b', 'c', 'd'], 2, 0), ['c', 'a', 'b', 'd']);
});

void test('dragging a photo later keeps the others in order', () => {
	assert.deepEqual(movedTo(['a', 'b', 'c', 'd'], 0, 2), ['b', 'c', 'a', 'd']);
});

void test('a drop past either end lands at that end', () => {
	assert.deepEqual(movedTo(['a', 'b', 'c'], 1, 9), ['a', 'c', 'b']);
	assert.deepEqual(movedTo(['a', 'b', 'c'], 1, -4), ['b', 'a', 'c']);
});

void test('an unknown starting place leaves the order alone', () => {
	assert.deepEqual(movedTo(['a', 'b'], 5, 0), ['a', 'b']);
});

void test('orders match only with the same ids in the same places', () => {
	assert.equal(sameOrder(['a', 'b'], ['a', 'b']), true);
	assert.equal(sameOrder(['a', 'b'], ['b', 'a']), false);
	assert.equal(sameOrder(['a'], ['a', 'b']), false);
});

void test('the first badge names the cover and the rest are numbered', () => {
	assert.equal(photoBadge(0), '1 · Cover');
	assert.equal(photoBadge(4), '5');
});
