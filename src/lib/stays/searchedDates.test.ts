import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rememberSearchedDates, searchedDates } from '#lib/stays/searchedDates.ts';

const start = new Date(2026, 11, 20);
const end = new Date(2026, 11, 24);
const EMPTY = { start: null, end: null };

void test('no dates are known before a search', () => {
	assert.deepEqual(searchedDates(), EMPTY);
});

void test('dates from the search bar are remembered', () => {
	rememberSearchedDates({ dateMode: 'dates', start, end });
	assert.deepEqual(searchedDates(), { start, end });
});

void test('clearing the search bar forgets the dates', () => {
	rememberSearchedDates({ dateMode: 'dates', start, end });
	rememberSearchedDates({ dateMode: 'dates', start: null, end: null });
	assert.deepEqual(searchedDates(), EMPTY);
});

void test('a flexible search has no dates to carry over', () => {
	rememberSearchedDates({ dateMode: 'flex', start, end });
	assert.deepEqual(searchedDates(), EMPTY);
});
