import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	DRAFT_INTERVAL_MS,
	DraftStreamer,
	TYPING_PING_MS,
	TYPING_VISIBLE_MS,
	TypingPinger,
	TypingWatch
} from './typing.ts';

void test('the first keystroke pings at once and the rest of a burst stays quiet', () => {
	const pinger = new TypingPinger();
	assert.equal(pinger.shouldPing('h', 0), true);
	assert.equal(pinger.shouldPing('he', 100), false);
	assert.equal(pinger.shouldPing('hel', TYPING_PING_MS - 1), false);
	assert.equal(pinger.shouldPing('hell', TYPING_PING_MS), true);
});

void test('a blank draft never pings', () => {
	const pinger = new TypingPinger();
	assert.equal(pinger.shouldPing('   ', 0), false);
});

void test('after sending, the next draft pings straight away', () => {
	const pinger = new TypingPinger();
	pinger.shouldPing('hi', 0);
	pinger.reset();
	assert.equal(pinger.shouldPing('again', 10), true);
});

void test('stays well under the 60 requests a minute limit while typing nonstop', () => {
	const pinger = new TypingPinger();
	let pings = 0;
	for (let now = 0; now < 60_000; now += 50) if (pinger.shouldPing('x', now)) pings += 1;
	assert.ok(pings <= 15, `pinged ${pings} times`);
});

void test('the indicator shows after a ping and hides when pings stop', () => {
	const watch = new TypingWatch();
	assert.equal(watch.isTyping(0), false);
	watch.heard(1000);
	assert.equal(watch.isTyping(1000 + TYPING_VISIBLE_MS - 1), true);
	assert.equal(watch.isTyping(1000 + TYPING_VISIBLE_MS), false);
});

void test('a ping every few seconds keeps the indicator on continuously', () => {
	const watch = new TypingWatch();
	for (let now = 0; now <= 20_000; now += TYPING_PING_MS) {
		watch.heard(now);
		assert.equal(watch.isTyping(now + TYPING_PING_MS - 1), true);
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
	assert.deepEqual(streamer.next('H', 0), { send: true, retryIn: 0 });
});

void test('fast typing is batched and the latest text follows when the gap is up', () => {
	const streamer = new DraftStreamer();
	streamer.next('H', 0);
	assert.deepEqual(streamer.next('He', 40), { send: false, retryIn: DRAFT_INTERVAL_MS - 40 });
	assert.deepEqual(streamer.next('Hey', DRAFT_INTERVAL_MS), { send: true, retryIn: 0 });
});

void test('an unchanged draft is not sent again', () => {
	const streamer = new DraftStreamer();
	streamer.next('Hey', 0);
	assert.equal(streamer.next('Hey', 10_000).send, false);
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
