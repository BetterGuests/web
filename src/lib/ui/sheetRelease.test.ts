import assert from 'node:assert/strict';
import { test } from 'node:test';
import { releaseVelocity, resistedTop, stageAfterRelease } from './sheetRelease.ts';

const order = ['full', 'half', 'closed'] as const;
const tops = { full: 89, half: 400, closed: 800 };

void test('velocity is measured over the last moments of the drag', () => {
	const samples = [
		{ y: 0, time: 0 },
		{ y: 100, time: 150 },
		{ y: 160, time: 200 },
		{ y: 220, time: 250 }
	];
	assert.ok(Math.abs(releaseVelocity(samples, 250) - 1.2) < 1e-9);
	assert.equal(releaseVelocity([{ y: 5, time: 10 }], 20), 0);
	assert.equal(releaseVelocity(samples, 1000), 0);
});

void test('the sheet follows the finger in range and resists past the ends', () => {
	assert.equal(resistedTop(300, 89, 800, 800), 300);
	const over = resistedTop(900, 89, 800, 800);
	assert.ok(over > 800 && over < 900);
	const under = resistedTop(-100, 89, 800, 800);
	assert.ok(under < 89 && under > -11);
	assert.ok(resistedTop(1200, 89, 800, 800) - 800 < 400);
});

void test('a slow drag settles on the nearest stage', () => {
	assert.equal(
		stageAfterRelease(order, tops, { start: 'half', top: 700, velocity: 0, delta: 300 }),
		'closed'
	);
	assert.equal(
		stageAfterRelease(order, tops, { start: 'half', top: 250, velocity: 0, delta: -150 }),
		'full'
	);
});

void test('a short drag that clears the step distance still moves one stage', () => {
	assert.equal(
		stageAfterRelease(order, tops, { start: 'half', top: 440, velocity: 0, delta: 45 }),
		'closed'
	);
	assert.equal(
		stageAfterRelease(order, tops, { start: 'half', top: 380, velocity: 0, delta: -20 }),
		'half'
	);
});

void test('a flick carries the sheet past the halfway point it never reached', () => {
	assert.equal(
		stageAfterRelease(order, tops, { start: 'half', top: 430, velocity: 1.4, delta: 30 }),
		'closed'
	);
	assert.equal(
		stageAfterRelease(order, tops, { start: 'closed', top: 700, velocity: -2, delta: -100 }),
		'half'
	);
});

void test('only a hard flick skips the middle stage', () => {
	assert.equal(
		stageAfterRelease(order, tops, { start: 'closed', top: 700, velocity: -3.5, delta: -100 }),
		'full'
	);
});

void test('a flick against the drag wins, and the ends hold', () => {
	assert.equal(
		stageAfterRelease(order, tops, { start: 'half', top: 480, velocity: -0.9, delta: 80 }),
		'full'
	);
	assert.equal(
		stageAfterRelease(order, tops, { start: 'full', top: 80, velocity: -2, delta: -30 }),
		'full'
	);
});
