import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUNDLE_COUNT } from './constants.ts';
import { PREVIEW_ROOMS, PREVIEW_STEPS, isRoomEarned } from './preview.ts';

void test('shows one room for every bundle', () => {
	assert.equal(PREVIEW_ROOMS.length, BUNDLE_COUNT);
});

void test('checks tasks off from top to bottom', () => {
	const steps = PREVIEW_ROOMS.flatMap((room) => room.tasks.map((task) => task.step));
	assert.deepEqual(
		steps,
		Array.from({ length: PREVIEW_STEPS }, (_, index) => index + 1)
	);
});

void test('a room pays only once its last task is checked', () => {
	for (const room of PREVIEW_ROOMS) {
		const last = room.tasks[room.tasks.length - 1]?.step ?? 0;
		assert.equal(isRoomEarned(room, last - 1), false);
		assert.equal(isRoomEarned(room, last), true);
	}
});
