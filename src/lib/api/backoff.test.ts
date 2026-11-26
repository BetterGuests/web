import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reconnectDelay } from './backoff.ts';

void test('reconnect waits double each attempt and never past thirty seconds', () => {
	assert.deepEqual(
		[0, 1, 2, 3, 4, 5, 6].map((attempt) => reconnectDelay(attempt, 1)),
		[1000, 2000, 4000, 8000, 16000, 30000, 30000]
	);
});

void test('jitter spreads reconnects so a server restart is not hit by everyone at once', () => {
	assert.equal(reconnectDelay(2, 0), 2800);
	assert.equal(reconnectDelay(2, 0.5), 3400);
	assert.equal(reconnectDelay(2, 1), 4000);
});
