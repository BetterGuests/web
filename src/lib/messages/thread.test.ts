import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	groupReactions,
	isMissingConversation,
	isRetryable,
	mergeMessages,
	reconcileLatest,
	replyTimeLabel,
	retryDelay,
	toggledLocally,
	withRemovalNote,
	withoutMessage,
	type ThreadMessage
} from './thread.ts';

function message(id: string, createdAt: string, extra: Partial<ThreadMessage> = {}): ThreadMessage {
	return {
		id,
		conversationId: 'c',
		senderRole: 'guest',
		body: id,
		createdAt,
		reactions: [],
		...extra
	};
}

void test('a realtime echo and the HTTP reply for the same send leave one bubble', () => {
	const pending = message('m1', '2026-11-25T12:00:05Z', { status: 'sending' });
	const echo = message('m1', '2026-11-25T12:00:04Z');
	const afterEcho = mergeMessages([pending], [echo]);
	const afterReply = mergeMessages(afterEcho, [echo]);
	assert.deepEqual(
		afterReply.map((line) => [line.id, line.status]),
		[['m1', undefined]]
	);
});

void test('a late pending copy never overwrites the confirmed message', () => {
	const confirmed = message('m1', '2026-11-25T12:00:04Z');
	const stale = message('m1', '2026-11-25T12:00:05Z', { status: 'sending' });
	assert.equal(mergeMessages([confirmed], [stale])[0]?.status, undefined);
});

void test('pending messages stay at the bottom even when the clock is behind the server', () => {
	const pending = message('local', '2026-11-25T11:00:00Z', { status: 'sending' });
	const fromThem = message('theirs', '2026-11-25T12:00:00Z');
	assert.deepEqual(
		mergeMessages([pending], [fromThem]).map((line) => line.id),
		['theirs', 'local']
	);
});

void test('catching up drops messages deleted while offline but keeps older history and unsent drafts', () => {
	const older = message('older', '2026-11-25T09:00:00Z');
	const pageStart = message('pageStart', '2026-11-25T10:00:00Z');
	const deleted = message('deleted', '2026-11-25T10:30:00Z');
	const kept = message('kept', '2026-11-25T11:00:00Z');
	const unsent = message('unsent', '2026-11-25T12:00:00Z', { status: 'failed' });
	const latest = [pageStart, kept];

	const result = reconcileLatest([older, pageStart, deleted, kept, unsent], latest, true);

	assert.deepEqual(
		result.map((line) => line.id),
		['older', 'pageStart', 'kept', 'unsent']
	);
});

void test('catching up with the whole history replaces everything confirmed', () => {
	const gone = message('gone', '2026-11-25T08:00:00Z');
	const kept = message('kept', '2026-11-25T11:00:00Z');
	assert.deepEqual(
		reconcileLatest([gone, kept], [kept], false).map((line) => line.id),
		['kept']
	);
});

void test('withoutMessage removes only the named message', () => {
	const lines = [message('a', '1'), message('b', '2')];
	assert.deepEqual(
		withoutMessage(lines, 'a').map((line) => line.id),
		['b']
	);
});

void test('reactions group by emoji and mark the ones the viewer added', () => {
	const groups = groupReactions(
		[
			{ emoji: '❤️', role: 'guest' },
			{ emoji: '❤️', role: 'host' },
			{ emoji: '👍', role: 'host' }
		],
		'guest'
	);
	assert.deepEqual(groups, [
		{ emoji: '❤️', count: 2, mine: true },
		{ emoji: '👍', count: 1, mine: false }
	]);
});

void test('toggling a reaction locally adds it once and removes it on the second tap', () => {
	const added = toggledLocally([], '😂', 'host');
	assert.deepEqual(added, [{ emoji: '😂', role: 'host' }]);
	assert.deepEqual(toggledLocally(added, '😂', 'host'), []);
	assert.equal(toggledLocally([{ emoji: '😂', role: 'guest' }], '😂', 'host').length, 2);
});

void test('network failures, rate limits and server errors retry; bad requests do not', () => {
	for (const status of [0, 408, 429, 500, 503])
		assert.equal(isRetryable(status), true, String(status));
	for (const status of [400, 401, 403, 404])
		assert.equal(isRetryable(status), false, String(status));
});

void test('retry delay doubles and is capped', () => {
	assert.deepEqual([1, 2, 3, 4, 5, 6].map(retryDelay), [1000, 2000, 4000, 8000, 8000, 8000]);
});

void test('reply time reads like a person would say it', () => {
	assert.equal(replyTimeLabel(undefined), '');
	assert.equal(replyTimeLabel(3), 'within a few minutes');
	assert.equal(replyTimeLabel(12), 'within 15 minutes');
	assert.equal(replyTimeLabel(60), 'within an hour');
	assert.equal(replyTimeLabel(150), 'within a few hours');
	assert.equal(replyTimeLabel(600), 'within a day');
	assert.equal(replyTimeLabel(2000), 'in a day or more');
});

void test('a message the other person deleted leaves a note with none of its text', () => {
	const lines = [
		message('a', '1', { body: 'secret', reactions: [{ emoji: '❤️', role: 'host' }] }),
		message('b', '2')
	];
	const [note, kept] = withRemovalNote(lines, 'a');
	assert.ok(note && kept);
	assert.equal(note.removed, true);
	assert.equal(note.body, '');
	assert.deepEqual(note.reactions, []);
	assert.equal(kept.removed, undefined);
});

void test('a conversation that is gone or has a bad id is missing', () => {
	assert.equal(isMissingConversation(404), true);
	assert.equal(isMissingConversation(400), true);
});

void test('a conversation that failed to load is not missing', () => {
	for (const status of [0, 401, 403, 429, 500, 503]) {
		assert.equal(isMissingConversation(status), false, String(status));
	}
});

void test('a refreshed photo keeps the address already on screen', () => {
	const shown = {
		id: 'photo',
		conversationId: 'c',
		senderRole: 'guest' as const,
		body: '',
		createdAt: '2026-01-01T00:00:00Z',
		reactions: [],
		imageUrl: 'first'
	};
	const fresh = { ...shown, imageUrl: 'second' };
	assert.equal(mergeMessages([shown], [fresh])[0]?.imageUrl, 'first');
	assert.equal(reconcileLatest([shown], [fresh], false)[0]?.imageUrl, 'first');
	assert.equal(mergeMessages([{ ...shown, imageUrl: '' }], [fresh])[0]?.imageUrl, 'second');
});
