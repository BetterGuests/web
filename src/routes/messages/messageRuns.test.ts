import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ChatMessage, SenderRole } from '#lib/api/messages.ts';
import { endsRun } from './messageRuns.ts';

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
