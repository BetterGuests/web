import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listingProgress } from './listingProgress.ts';

const draft = { status: 'draft', nightlyCents: 0, photos: [] };
const fivePhotos = [{}, {}, {}, {}, {}];
const dressed = { status: 'draft', nightlyCents: 12000, photos: fivePhotos };

void test('a new draft is on the photos step', () => {
	assert.deepEqual(listingProgress(draft, null), {
		done: 1,
		total: 5,
		next: 'photos',
		label: 'Step 2 of 5'
	});
});

void test('a price without a photo stays on the photos step', () => {
	assert.equal(listingProgress({ ...draft, nightlyCents: 12000 }, null).next, 'photos');
});

void test('four photos are not enough to leave the photos step', () => {
	assert.equal(listingProgress({ ...dressed, photos: [{}, {}, {}, {}] }, null).next, 'photos');
});

void test('photos without a price move on to the price step', () => {
	assert.deepEqual(listingProgress({ ...draft, photos: fivePhotos }, null), {
		done: 2,
		total: 5,
		next: 'price',
		label: 'Step 3 of 5'
	});
});

void test('photos and price move on to proof', () => {
	assert.deepEqual(listingProgress(dressed, null), {
		done: 3,
		total: 5,
		next: 'proof',
		label: 'Step 4 of 5'
	});
});

void test('a rejected proof must be sent again', () => {
	assert.equal(listingProgress(dressed, 'rejected').label, 'Step 4 of 5');
});

void test('a proof waiting for review is not counted as done', () => {
	assert.deepEqual(listingProgress(dressed, 'submitted'), {
		done: 3,
		total: 5,
		next: 'proof',
		label: 'In review'
	});
});

void test('an approved proof leaves only publishing', () => {
	assert.deepEqual(listingProgress(dressed, 'approved'), {
		done: 4,
		total: 5,
		next: 'proof',
		label: 'Step 5 of 5'
	});
});

void test('an approved listing missing a photo goes back to photos', () => {
	const progress = listingProgress({ ...dressed, photos: [] }, 'approved');
	assert.equal(progress.next, 'photos');
	assert.equal(progress.done, 3);
});

void test('a published listing is complete', () => {
	assert.deepEqual(listingProgress({ ...dressed, status: 'published' }, 'approved'), {
		done: 5,
		total: 5,
		next: 'view',
		label: 'View listing'
	});
});
