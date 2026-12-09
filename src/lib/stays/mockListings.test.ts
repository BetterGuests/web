import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readArray, readField, readNumber, readString } from '../api/json.ts';
import { groupByMacroRegion } from './macroRegions.ts';
import { findMockListing, isMockListingId, mockListings } from './mockListings.ts';

const NOW = Date.parse('2026-12-01T00:00:00Z');
const listings = mockListings(NOW);

const located = listings.map((listing) => {
	const place = readField(listing, 'location');
	return { location: `${readString(place, 'city')}, ${readString(place, 'region')}` };
});

void test('gives every mock listing a unique id the loader can recognize', () => {
	const ids = listings.map((listing) => readString(listing, 'id'));
	assert.equal(new Set(ids).size, ids.length);
	assert.ok(ids.every(isMockListingId));
});

void test('fills every home page row so grouping can be judged', () => {
	const groups = groupByMacroRegion(located);
	assert.deepEqual(
		groups.map((group) => group.name),
		['West Coast', 'East Coast', 'Midwest', 'More places']
	);
	assert.ok(groups.every((group) => group.items.length >= 2));
});

void test('covers the card states a designer needs to see', () => {
	const ratings = listings.map((listing) => readField(listing, 'rating'));
	assert.ok(ratings.some((rating) => rating === null));
	assert.ok(ratings.some((rating) => readNumber(rating, 'average') >= 4.9));
	assert.ok(listings.some((listing) => readString(listing, 'type') !== 'entire_place'));
	assert.ok(listings.every((listing) => readArray(listing, 'photos').length > 1));
});

void test('finds one mock listing by id', () => {
	assert.ok(findMockListing('mock-01', NOW));
	assert.equal(findMockListing('mock-99', NOW), null);
});
