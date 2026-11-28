import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	DRAFT_INTERVAL_MS,
	DRAFT_REFRESH_MS,
	DraftStreamer,
	LIVE_DRAFT_VISIBLE_MS,
	TYPING_VISIBLE_MS,
	TypingWatch
} from './typing.ts';

void test('the indicator shows after a ping and hides when pings stop', () => {
	const watch = new TypingWatch();
	assert.equal(watch.isTyping(0), false);
	watch.heard(1000);
	assert.equal(watch.isTyping(1000 + TYPING_VISIBLE_MS - 1), true);
	assert.equal(watch.isTyping(1000 + TYPING_VISIBLE_MS), false);
});

void test('a ping every few seconds keeps the indicator on continuously', () => {
	const watch = new TypingWatch();
	for (let now = 0; now <= 20_000; now += 4000) {
		watch.heard(now);
		assert.equal(watch.isTyping(now + 4000 - 1), true);
	}
});

void test('their message arriving hides the indicator immediately', () => {
	const watch = new TypingWatch();
	watch.heard(0);
	watch.stopped();
	assert.equal(watch.isTyping(1), false);
});

void test('the first letter of a live draft goes out at once', () => {
	const streamer = new DraftStreamer();
	assert.deepEqual(streamer.next('H', 0), { send: true, retryIn: DRAFT_REFRESH_MS });
});

void test('fast typing is batched and the latest text follows when the gap is up', () => {
	const streamer = new DraftStreamer();
	streamer.next('H', 0);
	assert.deepEqual(streamer.next('He', 40), { send: false, retryIn: DRAFT_INTERVAL_MS - 40 });
	assert.deepEqual(streamer.next('Hey', DRAFT_INTERVAL_MS), {
		send: true,
		retryIn: DRAFT_REFRESH_MS
	});
});

void test('an unchanged draft is not repeated before the refresh is due', () => {
	const streamer = new DraftStreamer();
	streamer.next('Hey', 0);
	assert.deepEqual(streamer.next('Hey', 1000), { send: false, retryIn: DRAFT_REFRESH_MS - 1000 });
});

void test('text left in the box is repeated so their bubble stays up', () => {
	const streamer = new DraftStreamer();
	streamer.next('Hey', 0);
	assert.deepEqual(streamer.next('Hey', DRAFT_REFRESH_MS), {
		send: true,
		retryIn: DRAFT_REFRESH_MS
	});
});

void test('an empty box is never repeated', () => {
	const streamer = new DraftStreamer();
	assert.deepEqual(streamer.next('', DRAFT_REFRESH_MS), { send: false, retryIn: 0 });
});

void test('a bubble outlasts a background tab that only wakes once a minute', () => {
	const watch = new TypingWatch();
	watch.heard(0, LIVE_DRAFT_VISIBLE_MS);
	assert.equal(watch.isTyping(60_000), true);
});

void test('clearing the box is sent straight away so their bubble disappears', () => {
	const streamer = new DraftStreamer();
	streamer.next('Hey', 0);
	assert.equal(streamer.showing, true);
	assert.deepEqual(streamer.next('', 10), { send: true, retryIn: 0 });
	assert.equal(streamer.showing, false);
});

void test('a live draft stays on screen longer than a plain typing ping', () => {
	const watch = new TypingWatch();
	watch.heard(0, 20_000);
	assert.equal(watch.isTyping(TYPING_VISIBLE_MS + 1), true);
});
