import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pullsSheetDown } from './pullSheet.ts';

void test('a downward swipe at the top of the list moves the sheet', () => {
	assert.equal(pullsSheetDown(2, 20, 0), true);
});

void test('a downward swipe in a scrolled list scrolls the list', () => {
	assert.equal(pullsSheetDown(0, 20, 120), false);
});

void test('an upward swipe scrolls the list', () => {
	assert.equal(pullsSheetDown(0, -20, 0), false);
});

void test('a sideways swipe stays with the photos', () => {
	assert.equal(pullsSheetDown(30, 8, 0), false);
});
