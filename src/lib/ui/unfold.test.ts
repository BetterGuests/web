import assert from 'node:assert/strict';
import { test } from 'node:test';
import { unfoldClip } from './unfold.ts';

const screen = { top: 0, right: 400, bottom: 800, left: 0, width: 400, height: 800 };
const pill = { top: 12, right: 340, bottom: 64, left: 60, width: 280, height: 52 };

void test('the sheet starts clipped to the search pill', () => {
	assert.equal(unfoldClip(pill, screen, 0), 'inset(12px 60px 736px 60px round 26px)');
});

void test('the sheet ends covering the whole screen with square corners', () => {
	assert.equal(unfoldClip(pill, screen, 1), 'inset(0px 0px 0px 0px round 0px)');
});

void test('a pill scrolled above the screen never produces a negative inset', () => {
	const above = { ...pill, top: -80, bottom: -28 };
	assert.equal(unfoldClip(above, screen, 0), 'inset(0px 60px 828px 60px round 26px)');
});
