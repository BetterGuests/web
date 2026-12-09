import assert from 'node:assert/strict';
import { test } from 'node:test';
import { closingShape, morphStyle, openingShape } from './morph.ts';

const pill = { top: 12, right: 330, bottom: 68, left: 60, width: 270, height: 56 };
const screen = { top: 0, right: 390, bottom: 804, left: 0, width: 390, height: 804 };
const closed = { spread: 0, drop: 0, split: 0 };
const open = { spread: 1, drop: 1, split: 1 };

void test('a closed container has exactly the shape of the bar it grows from', () => {
	assert.equal(
		morphStyle(pill, screen, 0, closed),
		'--morph: 0; --morph-split: 0; --morph-top: 12px; --morph-right: 60px; --morph-bottom: 736px; --morph-left: 60px; --morph-radius: 28px'
	);
});

void test('an open container fills its box and takes its resting corners', () => {
	assert.equal(
		morphStyle(pill, screen, 24, open),
		'--morph: 1; --morph-split: 1; --morph-top: 0px; --morph-right: 0px; --morph-bottom: 0px; --morph-left: 0px; --morph-radius: 24px'
	);
});

void test('a card below the bar starts by reaching up to cover the bar', () => {
	const card = { ...screen, top: 62 };
	assert.match(morphStyle(pill, card, 20, closed), /--morph-top: -50px;/);
});

void test('both directions start on one shape and end exactly on the other', () => {
	for (const shape of [openingShape, closingShape]) {
		assert.ok(Math.abs(shape(0).drop) < 1e-9);
		assert.ok(Math.abs(shape(1).spread - 1) < 1e-9);
		assert.ok(Math.abs(shape(1).drop - 1) < 1e-9);
		assert.ok(Math.abs(shape(0).split) < 1e-9);
		assert.ok(Math.abs(shape(1).split - 1) < 1e-9);
	}
});

void test('opening spreads sideways before it drops, then wobbles past its size', () => {
	assert.ok(openingShape(0.2).spread > openingShape(0.2).drop);
	assert.ok(openingShape(0.86).drop > 1);
});

void test('a wobble never pushes colour or fade past fully open', () => {
	assert.match(
		morphStyle(pill, screen, 0, { spread: 1.04, drop: 1.04, split: 1.04 }),
		/--morph: 1;/
	);
});

void test('closing settles onto the bar without shrinking past it', () => {
	for (let step = 0; step <= 20; step++) {
		assert.ok(closingShape(step / 20).drop >= 0);
	}
});

void test('the panel stays joined to the bar while growing, then pulls away', () => {
	assert.ok(Math.abs(openingShape(0.3).split) < 1e-9);
	assert.ok(openingShape(0.3).drop > 0.4);
});

void test('closing merges the panel back before the container has shrunk away', () => {
	assert.equal(closingShape(0.5).split, 0);
	assert.ok(closingShape(0.5).drop > 0);
});
