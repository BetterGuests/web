import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { HOLD_MS, SLOP_PX, holdToDrag } from './holdToDrag.ts';

function setUp() {
	mock.timers.enable({ apis: ['setTimeout'] });
	const target = new EventTarget();
	const moves: [number, number][] = [];
	const stop = holdToDrag(target, {
		onmove: (dx, dy) => moves.push([dx, dy]),
		onhold: () => undefined
	});
	const touch = (type: string, x = 0, y = 0) => {
		const event = new Event(type, { cancelable: true });
		Object.assign(event, { touches: [{ clientX: x, clientY: y }] });
		target.dispatchEvent(event);
		return event;
	};
	const finish = () => {
		stop();
		mock.timers.reset();
	};
	return { touch, moves, finish };
}

void test('a swipe scrolls the page and never turns the globe', () => {
	const { touch, moves, finish } = setUp();
	touch('touchstart', 0, 0);
	const swipe = touch('touchmove', 0, SLOP_PX + 20);
	mock.timers.tick(HOLD_MS);
	const later = touch('touchmove', 0, 90);
	assert.deepEqual(moves, []);
	assert.equal(swipe.defaultPrevented, false);
	assert.equal(later.defaultPrevented, false);
	finish();
});

void test('holding still first turns the globe and keeps the page still', () => {
	const { touch, moves, finish } = setUp();
	touch('touchstart', 10, 10);
	mock.timers.tick(HOLD_MS);
	const drag = touch('touchmove', 40, 15);
	assert.deepEqual(moves, [[30, 5]]);
	assert.equal(drag.defaultPrevented, true);
	finish();
});

void test('lifting the finger ends the hold', () => {
	const { touch, moves, finish } = setUp();
	touch('touchstart');
	mock.timers.tick(HOLD_MS);
	touch('touchend');
	touch('touchmove', 50, 50);
	assert.deepEqual(moves, []);
	finish();
});
