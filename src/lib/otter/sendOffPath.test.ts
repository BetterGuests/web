import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEND_OFF_MS, sendOffAt } from './sendOffPath.ts';

void test('runs from fully off the left edge to fully off the right edge', () => {
	assert.equal(sendOffAt(0, 1000, 160).x, -160);
	assert.equal(sendOffAt(SEND_OFF_MS, 1000, 160).x, 1000);
	assert.equal(sendOffAt(SEND_OFF_MS, 1000, 160).done, true);
});

void test('only moves forward and keeps the run cycle between 0 and 1', () => {
	let last = -Infinity;
	for (let ms = 0; ms < SEND_OFF_MS; ms += 40) {
		const frame = sendOffAt(ms, 390, 120);
		assert.ok(frame.x >= last);
		assert.ok(frame.cycle >= 0 && frame.cycle < 1);
		assert.equal(frame.done, false);
		last = frame.x;
	}
});
