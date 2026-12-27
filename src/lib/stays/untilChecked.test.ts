import assert from 'node:assert/strict';
import { test } from 'node:test';
import { untilChecked } from './untilChecked.ts';

const now = () => Promise.resolve();
const failing = (status: number, times: number) => {
	const calls = { count: 0 };
	const send = () => {
		calls.count += 1;
		return calls.count <= times
			? Promise.reject(Object.assign(new Error('no'), { status }))
			: Promise.resolve();
	};
	return { calls, send };
};

void test('publishing is asked for again while photos are still being checked', async () => {
	const { calls, send } = failing(425, 3);
	await untilChecked(send, now);
	assert.equal(calls.count, 4);
});

void test('other refusals are final, and waiting has an end', async () => {
	const refused = failing(422, 1);
	await assert.rejects(untilChecked(refused.send, now));
	assert.equal(refused.calls.count, 1);
	const stuck = failing(425, 1000);
	await assert.rejects(untilChecked(stuck.send, now));
	assert.equal(stuck.calls.count, 15);
});
