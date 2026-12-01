import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ChatMessage, SenderRole } from '#lib/api/messages.ts';
import { dayRemains, endsRun, runEndIds } from './messageRuns.ts';

function message(senderRole: SenderRole, createdAt: string): ChatMessage {
	return { id: createdAt, conversationId: 'c', senderRole, body: 'hi', createdAt, reactions: [] };
}

const THREAD = [
	message('host', '2026-06-10T12:00:00'),
	message('host', '2026-06-10T12:01:00'),
	message('guest', '2026-06-10T12:02:00'),
	message('guest', '2026-06-11T12:00:00')
];

void test('endsRun marks only the last message a sender wrote in a row', () => {
	assert.equal(endsRun(THREAD, 0), false);
	assert.equal(endsRun(THREAD, 1), true);
});

void test('endsRun ends a run at a day break and at the end of the thread', () => {
	assert.equal(endsRun(THREAD, 2), true);
	assert.equal(endsRun(THREAD, 3), true);
});

void test('endsRun is false outside the thread', () => {
	assert.equal(endsRun(THREAD, 9), false);
});

void test('endsRun ends a run before a deleted-message note so the avatar stays on a real bubble', () => {
	const thread = [
		message('host', '2026-06-10T12:00:00'),
		{ ...message('host', '2026-06-10T12:01:00'), removed: true }
	];
	assert.equal(endsRun(thread, 0), true);
});

void test('runEndIds hands the tail to the earlier message while the last one is still leaving', () => {
	const ends = runEndIds(THREAD, new Map([[THREAD[1]?.id ?? '', false]]));
	assert.equal(ends.has(THREAD[0]?.id ?? ''), true);
	assert.equal(ends.has(THREAD[1]?.id ?? ''), true);
});

void test('runEndIds ends the earlier run when the leaving message turns into a note', () => {
	const ends = runEndIds(THREAD, new Map([[THREAD[1]?.id ?? '', true]]));
	assert.equal(ends.has(THREAD[0]?.id ?? ''), true);
});

void test('dayRemains is false once every message of a day is leaving for good', () => {
	const last = THREAD[3];
	assert.ok(last);
	assert.equal(dayRemains(THREAD, new Map([[last.id, false]]), last.createdAt), false);
	assert.equal(dayRemains(THREAD, new Map([[last.id, true]]), last.createdAt), true);
	assert.equal(dayRemains(THREAD, new Map(), last.createdAt), true);
});
