import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clampSheetTop, sheetTops, stageAfterSwipe } from './bottomSheet.ts';

const tops = sheetTops({ viewportHeight: 800, fullTop: 88, bottomInset: 92, peekHeight: 84 });

void test('the sheet rests at the top, the middle and just above the tab bar', () => {
	assert.deepEqual(tops, { full: 88, half: 400, peek: 624 });
});

void test('a short viewport never lets a stage rise above the full stage', () => {
	const short = sheetTops({ viewportHeight: 120, fullTop: 88, bottomInset: 92, peekHeight: 84 });
	assert.equal(short.half, 88);
	assert.equal(short.peek, 88);
});

void test('swiping up opens the sheet one stage', () => {
	assert.equal(stageAfterSwipe('peek', -80), 'half');
	assert.equal(stageAfterSwipe('half', -80), 'full');
});

void test('swiping down closes the sheet one stage', () => {
	assert.equal(stageAfterSwipe('full', 80), 'half');
	assert.equal(stageAfterSwipe('half', 80), 'peek');
});

void test('the sheet stays put at either end and on a short drag', () => {
	assert.equal(stageAfterSwipe('full', -80), 'full');
	assert.equal(stageAfterSwipe('peek', 80), 'peek');
	assert.equal(stageAfterSwipe('half', 20), 'half');
});

void test('dragging is held between the full and peek positions', () => {
	assert.equal(clampSheetTop(10, tops), 88);
	assert.equal(clampSheetTop(900, tops), 624);
	assert.equal(clampSheetTop(300, tops), 300);
});
