import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wishlistView } from './wishlistView.ts';

const full = { known: true, savedCount: 3, phase: 'ready' as const, shownCount: 3 };

void test('nothing is judged before the wishlists are read', () => {
	assert.equal(wishlistView({ ...full, known: false, savedCount: undefined }), 'loading');
});

void test('a wishlist that does not exist is missing', () => {
	assert.equal(wishlistView({ ...full, savedCount: undefined }), 'missing');
});

void test('a failed fetch never shows a full wishlist as empty', () => {
	assert.equal(wishlistView({ ...full, phase: 'failed', shownCount: 0 }), 'failed');
});

void test('stays still on their way show as loading', () => {
	assert.equal(wishlistView({ ...full, phase: 'loading', shownCount: 0 }), 'loading');
});

void test('a wishlist with nothing saved is empty even when the fetch failed', () => {
	assert.equal(wishlistView({ ...full, savedCount: 0, phase: 'failed', shownCount: 0 }), 'empty');
});

void test('saved stays that are no longer listed leave the wishlist empty', () => {
	assert.equal(wishlistView({ ...full, shownCount: 0 }), 'empty');
});

void test('loaded stays are shown', () => {
	assert.equal(wishlistView(full), 'stays');
});
