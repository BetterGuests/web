import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ChatMessage, OutgoingMessage } from '#lib/api/messages.ts';
import { createSendQueue, type Delivery } from './sendQueue.ts';
import type { ThreadMessage } from './thread.ts';

function pending(id: string): ThreadMessage {
	return {
		id,
		conversationId: 'c',
		senderRole: 'guest',
		body: id,
		createdAt: '2026-12-07T00:00:00Z',
		reactions: [],
		status: 'sending'
	};
}

function failure(status: number, message = ''): Error {
	return Object.assign(new Error(message), { status });
}

function settle(): Promise<void> {
	return new Promise((done) => setImmediate(done));
}

function harness(outcomes: (number | 'ok')[]) {
	const sent: string[] = [];
	const uploads: Blob[] = [];
	const queue = createSendQueue({
		upload: (_conversation, photo) => {
			uploads.push(photo);
			return Promise.resolve('key');
		},
		send: (_conversation, outgoing: OutgoingMessage) => {
			const outcome = outcomes.shift() ?? 'ok';
			if (outcome !== 'ok') return Promise.reject(failure(outcome, 'no'));
			sent.push(outgoing.id);
			return Promise.resolve({ ...pending(outgoing.id), status: undefined } as ChatMessage);
		},
		wait: () => Promise.resolve()
	});
	const events: Delivery[] = [];
	queue.subscribe('c', (delivery) => events.push(delivery));
	return { queue, sent, uploads, events };
}

void test('keeps trying while the server cannot be reached', async () => {
	const { queue, sent, events } = harness([0, 0, 0, 0, 0, 0, 503, 'ok']);
	queue.add('c', { id: 'a', body: 'a' }, pending('a'));
	await settle();
	assert.deepEqual(sent, ['a']);
	assert.deepEqual(
		events.map((event) => event.kind),
		['sent']
	);
	assert.deepEqual(queue.waiting('c'), []);
});

void test('delivers queued messages in the order they were written', async () => {
	const { queue, sent } = harness([0, 0, 'ok', 'ok']);
	queue.add('c', { id: 'a', body: 'a' }, pending('a'));
	queue.add('c', { id: 'b', body: 'b' }, pending('b'));
	await settle();
	assert.deepEqual(sent, ['a', 'b']);
});

void test('uploads a photo once however often the send is retried', async () => {
	const { queue, uploads } = harness([0, 0, 'ok']);
	queue.add('c', { id: 'a', body: '', photo: new Blob(['x']) }, pending('a'));
	await settle();
	assert.equal(uploads.length, 1);
});

void test('keeps a refused message with its reason and moves on to the next', async () => {
	const { queue, sent, events } = harness([422, 'ok']);
	queue.add('c', { id: 'a', body: 'a' }, pending('a'));
	queue.add('c', { id: 'b', body: 'b' }, pending('b'));
	await settle();
	assert.deepEqual(sent, ['b']);
	assert.deepEqual(events[0], { kind: 'failed', id: 'a', reason: 'no' });
	const kept = queue.entry('a');
	assert.ok(kept);
	assert.equal(kept.message.status, 'failed');
	assert.equal(kept.refused, true);
});

void test('sends again on request after a failure', async () => {
	const { queue, sent } = harness([403, 'ok']);
	queue.add('c', { id: 'a', body: 'a' }, pending('a'));
	await settle();
	queue.retry('a');
	await settle();
	assert.deepEqual(sent, ['a']);
});

void test('never sends a message removed while it was waiting', async () => {
	let release: () => void = () => undefined;
	const sent: string[] = [];
	const queue = createSendQueue({
		upload: () => Promise.resolve('key'),
		send: (_conversation, outgoing) => {
			sent.push(outgoing.id);
			return Promise.reject(failure(0));
		},
		wait: () => new Promise<void>((done) => (release = done))
	});
	queue.add('c', { id: 'a', body: 'a' }, pending('a'));
	await settle();
	queue.remove('a');
	release();
	await settle();
	assert.deepEqual(sent, ['a']);
});
