import { mock, test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createReplayGate } from './replayGate.ts';

const REST_MS = 2000;

function setup(context: TestContext) {
	context.mock.timers.enable({ apis: ['setTimeout'] });
	const finishers: (() => void)[] = [];
	const cancel = mock.fn();
	const gate = createReplayGate((done) => {
		finishers.push(done);
		return cancel;
	}, REST_MS);
	return {
		gate,
		cancel,
		plays: () => finishers.length,
		finish: () => finishers.at(-1)?.(),
		wait: (ms: number) => {
			context.mock.timers.tick(ms);
		}
	};
}

void test('ignores a request while it is already playing', (context) => {
	const { gate, plays, finish, wait } = setup(context);
	gate.request();
	gate.request();
	finish();
	wait(REST_MS);
	assert.equal(plays(), 1);
});

void test('does not repeat on its own', (context) => {
	const { gate, plays, finish, wait } = setup(context);
	gate.request();
	finish();
	wait(REST_MS * 5);
	assert.equal(plays(), 1);
});

void test('holds an early request until the rest is over', (context) => {
	const { gate, plays, finish, wait } = setup(context);
	gate.request();
	finish();
	gate.request();
	wait(REST_MS - 1);
	assert.equal(plays(), 1);
	wait(1);
	assert.equal(plays(), 2);
});

void test('drops an early request that is withdrawn', (context) => {
	const { gate, plays, finish, wait } = setup(context);
	gate.request();
	finish();
	gate.request();
	gate.withdraw();
	wait(REST_MS);
	assert.equal(plays(), 1);
});

void test('plays at once after the rest is over', (context) => {
	const { gate, plays, finish, wait } = setup(context);
	gate.request();
	finish();
	wait(REST_MS);
	gate.request();
	assert.equal(plays(), 2);
});

void test('cancels playback when disposed', (context) => {
	const { gate, cancel } = setup(context);
	gate.request();
	gate.dispose();
	assert.equal(cancel.mock.callCount(), 1);
});
