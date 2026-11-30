import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guestFavoriteBadge, isRareFind, reviewHighlights } from './badges.ts';

const TODAY = new Date(2026, 10, 29, 15, 30);
const day = (offset: number) => new Date(2026, 10, 29 + offset);

void test('guest favorite needs both a high average and enough reviews', () => {
	assert.equal(guestFavoriteBadge(4.9, 5), 'Guest favorite');
	assert.equal(guestFavoriteBadge(4.89, 50), undefined);
	assert.equal(guestFavoriteBadge(5, 4), undefined);
	assert.equal(guestFavoriteBadge(null, 0), undefined);
});

void test('rare find starts when 36 of the next 60 nights are taken', () => {
	assert.equal(isRareFind([{ start: day(0), end: day(36) }], TODAY), true);
	assert.equal(isRareFind([{ start: day(0), end: day(35) }], TODAY), false);
});

void test('rare find ignores past nights and nights beyond the window', () => {
	assert.equal(isRareFind([{ start: day(-90), end: day(0) }], TODAY), false);
	assert.equal(isRareFind([{ start: day(60), end: day(200) }], TODAY), false);
});

void test('overlapping ranges count each night once', () => {
	const range = { start: day(0), end: day(20) };
	assert.equal(isRareFind([range, range], TODAY), false);
});

void test('review highlights need three reviews and a 4.9 category score', () => {
	const categories = { communication: 5, check_in: 4.9, location: 4.8 };
	assert.deepEqual(
		reviewHighlights({ count: 3, categories }).map((item) => item.key),
		['communication', 'check_in']
	);
	assert.deepEqual(reviewHighlights({ count: 2, categories }), []);
});

void test('review highlights stop at two', () => {
	const categories = { communication: 5, check_in: 5, location: 5, cleanliness: 5 };
	assert.equal(reviewHighlights({ count: 8, categories }).length, 2);
});
