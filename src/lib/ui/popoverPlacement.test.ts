import assert from 'node:assert/strict';
import { test } from 'node:test';
import { popoverSpot } from './popoverPlacement.ts';

const viewport = { width: 1200, height: 800 };

void test('lines a popover up with the right edge of its anchor', () => {
	const spot = popoverSpot({ top: 200, right: 1100 }, { width: 660, height: 500 }, viewport);
	assert.deepEqual(spot, { top: 200, left: 440 });
});

void test('lifts a popover that would run off the bottom', () => {
	const spot = popoverSpot({ top: 600, right: 1100 }, { width: 300, height: 400 }, viewport);
	assert.equal(spot.top, 384);
});

void test('keeps a margin above a popover whose anchor scrolled off the top', () => {
	const spot = popoverSpot({ top: -120, right: 1100 }, { width: 300, height: 400 }, viewport);
	assert.equal(spot.top, 16);
});

void test('keeps a margin above a popover taller than the viewport', () => {
	const spot = popoverSpot({ top: 300, right: 1100 }, { width: 300, height: 900 }, viewport);
	assert.equal(spot.top, 16);
});

void test('keeps a wide popover on screen when the anchor sits near the left edge', () => {
	const spot = popoverSpot({ top: 200, right: 400 }, { width: 660, height: 400 }, viewport);
	assert.equal(spot.left, 16);
});
