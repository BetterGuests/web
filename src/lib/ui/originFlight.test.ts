import assert from 'node:assert/strict';
import { test } from 'node:test';
import { originFrame } from './originFlight.ts';

void test('starts as the card: centred on it and clipped to its size', () => {
	const card = { left: 40, top: 100, width: 200, height: 240 };
	const sheet = { left: 320, top: 200, width: 640, height: 400 };
	assert.deepEqual(originFrame(card, sheet, 24), {
		translate: '-500px -180px',
		clipPath: 'inset(80px 220px round 24px)'
	});
});

void test('never clips outward when the card is bigger than the sheet', () => {
	const card = { left: 0, top: 0, width: 400, height: 500 };
	const sheet = { left: 0, top: 0, width: 300, height: 200 };
	assert.equal(originFrame(card, sheet, 12).clipPath, 'inset(0px 0px round 12px)');
});
