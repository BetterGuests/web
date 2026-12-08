import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sendThenFly } from './dartSend.ts';

void test('the plane flies only after the send has worked', async () => {
	const steps: string[] = [];
	await sendThenFly(
		async () => {
			await Promise.resolve();
			steps.push('sent');
		},
		async () => {
			await Promise.resolve();
			steps.push('flew');
		}
	);
	assert.deepEqual(steps, ['sent', 'flew']);
});

void test('a failed send throws the error and nothing flies', async () => {
	let flew = false;
	await assert.rejects(
		sendThenFly(
			() => Promise.reject(new Error('offline')),
			async () => {
				await Promise.resolve();
				flew = true;
			}
		),
		/offline/
	);
	assert.equal(flew, false);
});

void test('onSent runs between the send and the throw', async () => {
	const steps: string[] = [];
	await sendThenFly(
		async () => {
			await Promise.resolve();
			steps.push('sent');
		},
		async () => {
			await Promise.resolve();
			steps.push('flew');
		},
		() => steps.push('busy off')
	);
	assert.deepEqual(steps, ['sent', 'busy off', 'flew']);
});

void test('with no button bound, a successful send still resolves', async () => {
	await sendThenFly(() => Promise.resolve(), undefined);
});
