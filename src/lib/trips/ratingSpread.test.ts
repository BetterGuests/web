import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ratingSpread } from './ratingSpread.ts';
import type { Review } from './types.ts';

const review = (rating: number): Review => ({
	id: String(rating),
	listingTitle: 'Condo',
	authorRole: 'guest',
	authorName: 'Sam',
	rating,
	comment: '',
	createdAt: '2026-01-01'
});

void test('shares each star row across all reviews', () => {
	assert.deepEqual(ratingSpread([review(5), review(5), review(4), review(1)], 4), [
		{ stars: 5, share: 0.5 },
		{ stars: 4, share: 0.25 },
		{ stars: 3, share: 0 },
		{ stars: 2, share: 0 },
		{ stars: 1, share: 0.25 }
	]);
});

void test('is empty when only some reviews are loaded', () => {
	assert.deepEqual(ratingSpread([review(5)], 12), []);
});

void test('is empty without reviews', () => {
	assert.deepEqual(ratingSpread([], 0), []);
});
