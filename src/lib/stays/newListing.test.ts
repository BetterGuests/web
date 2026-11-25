import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NEW_LISTING_WINDOW_MS, isNewListing } from './newListing.ts';

const NOW = Date.parse('2026-11-25T12:00:00Z');
const aged = (ageMs: number, reviewCount = 0) => ({
	publishedAt: new Date(NOW - ageMs).toISOString(),
	reviewCount
});

void test('a listing published just now is new', () => {
	assert.equal(isNewListing(aged(0), NOW), true);
});

void test('a listing exactly two days old is still new', () => {
	assert.equal(isNewListing(aged(NEW_LISTING_WINDOW_MS), NOW), true);
});

void test('a listing older than two days is not new', () => {
	assert.equal(isNewListing(aged(NEW_LISTING_WINDOW_MS + 1), NOW), false);
});

void test('a fresh listing with a review is not new', () => {
	assert.equal(isNewListing(aged(0, 1), NOW), false);
});

void test('a listing without a readable publish date is not new', () => {
	assert.equal(isNewListing({ publishedAt: '', reviewCount: 0 }, NOW), false);
});
