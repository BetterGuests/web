import assert from 'node:assert/strict';
import { test } from 'node:test';
import { commitDistance, queueOrder, verdictFor } from './swipe.ts';

void test('a swipe right approves and a swipe left denies', () => {
	assert.equal(verdictFor(150, 320), 'accept');
	assert.equal(verdictFor(-150, 320), 'reject');
});

void test('a short swipe decides nothing', () => {
	assert.equal(verdictFor(60, 320), null);
	assert.equal(verdictFor(-60, 320), null);
	assert.equal(verdictFor(0, 0), null);
});

void test('a wide card never asks for more than a thumb can travel', () => {
	assert.equal(commitDistance(1000), 140);
});

void test('a skipped request goes to the back, in the order it was skipped', () => {
	const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
	assert.deepEqual(
		queueOrder(items, ['b', 'a']).map((item) => item.id),
		['c', 'b', 'a']
	);
});

void test('a skipped request that is gone leaves no gap', () => {
	assert.deepEqual(queueOrder([{ id: 'a' }], ['z']), [{ id: 'a' }]);
});
