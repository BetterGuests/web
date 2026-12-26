import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listingProgress } from './listingProgress.ts';

const draft = { status: 'draft', nightlyCents: 0, photos: [] };
const fivePhotos = [{}, {}, {}, {}, {}];
const dressed = { status: 'draft', nightlyCents: 12000, photos: fivePhotos };

void test('a new draft is on the photos step', () => {
	assert.deepEqual(listingProgress(draft), {
		done: 1,
		total: 4,
		next: 'photos',
		label: 'Step 2 of 4'
	});
});

void test('a price without a photo stays on the photos step', () => {
	assert.equal(listingProgress({ ...draft, nightlyCents: 12000 }).next, 'photos');
});

void test('four photos are not enough to leave the photos step', () => {
	assert.equal(listingProgress({ ...dressed, photos: [{}, {}, {}, {}] }).next, 'photos');
});

void test('photos without a price move on to the price step', () => {
	assert.deepEqual(listingProgress({ ...draft, photos: fivePhotos }), {
		done: 2,
		total: 4,
		next: 'price',
		label: 'Step 3 of 4'
	});
});

void test('photos and price leave only publishing, with no proof step', () => {
	assert.deepEqual(listingProgress(dressed), {
		done: 3,
		total: 4,
		next: 'publish',
		label: 'Step 4 of 4'
	});
});

void test('a photo we cannot use is named as the thing to fix', () => {
	const photos = [...fivePhotos, { screening: 'refused' }];
	const progress = listingProgress({ ...dressed, photos });
	assert.equal(progress.next, 'publish');
	assert.equal(progress.label, 'Check photos');
});

void test('a published listing is complete', () => {
	assert.deepEqual(listingProgress({ ...dressed, status: 'published' }), {
		done: 4,
		total: 4,
		next: 'view',
		label: 'View listing'
	});
});
