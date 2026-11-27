import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readListingPhotos } from './listingPhotos.ts';

void test('cards use the small version and fall back to the full photo without one', () => {
	const photos = readListingPhotos({
		photos: [
			{ url: 'full-b', position: 1, alt_text: 'Kitchen' },
			{ url: 'full-a', card_url: 'card-a', position: 0 }
		]
	});

	assert.deepEqual(photos, [
		{ url: 'full-a', cardUrl: 'card-a', alt: '' },
		{ url: 'full-b', cardUrl: 'full-b', alt: 'Kitchen' }
	]);
});

void test('a listing without photos has none', () => {
	assert.deepEqual(readListingPhotos({}), []);
});
