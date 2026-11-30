import assert from 'node:assert/strict';
import { test } from 'node:test';
import { profileAnchor } from './profileAnchor.ts';

void test('the trips anchor leaves the profile', () => {
	assert.deepEqual(profileAnchor('#trips'), { go: 'trips' });
});

void test('old wishlist anchors open the wishlists tab', () => {
	for (const hash of ['#saved', '#viewed', '#wishlists']) {
		assert.deepEqual(profileAnchor(hash), { go: 'tab', tab: 'wishlists' }, hash);
	}
});

void test('listings and reviews open their own tabs', () => {
	assert.deepEqual(profileAnchor('#listings'), { go: 'tab', tab: 'listings' });
	assert.deepEqual(profileAnchor('#reviews'), { go: 'tab', tab: 'reviews' });
});

void test('an empty or unknown anchor changes nothing', () => {
	for (const hash of ['', '#', '#nope', '#constructor']) {
		assert.equal(profileAnchor(hash), null, hash);
	}
});
