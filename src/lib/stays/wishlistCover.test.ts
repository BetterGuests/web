import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wishlistCover } from './wishlistCover.ts';

const photos = { first: 'first.jpg', second: 'second.jpg' };

void test('uses the earliest saved stay that has a photo', () => {
	assert.equal(wishlistCover(['gone', 'second', 'first'], photos), 'second.jpg');
});

void test('has no cover for an empty wishlist', () => {
	assert.equal(wishlistCover([], photos), undefined);
});

void test('has no cover when no saved stay has a photo', () => {
	assert.equal(wishlistCover(['gone'], photos), undefined);
});
