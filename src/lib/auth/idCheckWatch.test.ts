import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { watchIdCheck } from '#lib/auth/idCheckWatch.ts';
import type { VerificationStatus } from '#lib/auth/types.ts';

async function elapse(ms: number): Promise<void> {
	mock.timers.tick(ms);
	await new Promise((resolve) => setImmediate(resolve));
}

function watching(answers: (VerificationStatus | Error)[], repeat: boolean) {
	mock.timers.enable({ apis: ['setTimeout'] });
	const settled: VerificationStatus[] = [];
	let reads = 0;
	const watch = watchIdCheck({
		read: () => {
			const answer = answers[Math.min(reads, answers.length - 1)] ?? 'created';
			reads += 1;
			return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
		},
		onSettled: (status) => settled.push(status),
		delays: [10],
		repeat
	});
	return { watch, settled, reads: () => reads };
}

void test('a finished check is noticed without the window saying so', async () => {
	const { settled, reads } = watching(['created', 'completed'], true);
	await elapse(10);
	await elapse(10);
	await elapse(10);

	assert.deepEqual(settled, ['completed']);
	assert.equal(reads(), 2);
	mock.timers.reset();
});

void test('a failed read is tried again', async () => {
	const { settled } = watching([new Error('offline'), 'needs_review'], true);
	await elapse(10);
	await elapse(10);

	assert.deepEqual(settled, ['needs_review']);
	mock.timers.reset();
});

void test('checks after a closed window come to an end', async () => {
	const { settled, reads } = watching(['created'], false);
	await elapse(10);
	await elapse(10);
	await elapse(10);

	assert.deepEqual(settled, []);
	assert.equal(reads(), 1);
	mock.timers.reset();
});

void test('a stopped watch never reports', async () => {
	const { watch, settled, reads } = watching(['completed'], true);
	watch.stop();
	await elapse(10);

	assert.deepEqual(settled, []);
	assert.equal(reads(), 0);
	mock.timers.reset();
});
