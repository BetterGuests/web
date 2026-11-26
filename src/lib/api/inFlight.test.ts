import assert from 'node:assert/strict';
import { test } from 'node:test';
import { InFlight } from './inFlight.ts';

void test('three parts of the page asking at once make one request', async () => {
	const reads = new InFlight<string>();
	let calls = 0;
	const start = () => {
		calls += 1;
		return Promise.resolve('conversations');
	};

	const results = await Promise.all([
		reads.share('/api/v1/conversations', start),
		reads.share('/api/v1/conversations', start),
		reads.share('/api/v1/conversations', start)
	]);

	assert.equal(calls, 1);
	assert.deepEqual(results, ['conversations', 'conversations', 'conversations']);
});

void test('a later ask after the first finished makes a fresh request', async () => {
	const reads = new InFlight<number>();
	let calls = 0;
	const start = () => Promise.resolve(++calls);

	await reads.share('/a', start);
	assert.equal(await reads.share('/a', start), 2);
});

void test('different paths never share', async () => {
	const reads = new InFlight<string>();
	const [first, second] = await Promise.all([
		reads.share('/a', () => Promise.resolve('a')),
		reads.share('/b', () => Promise.resolve('b'))
	]);
	assert.deepEqual([first, second], ['a', 'b']);
});

void test('a failure is shared and then forgotten so the next ask retries', async () => {
	const reads = new InFlight<string>();
	await assert.rejects(reads.share('/a', () => Promise.reject(new Error('down'))));
	assert.equal(await reads.share('/a', () => Promise.resolve('back')), 'back');
});
