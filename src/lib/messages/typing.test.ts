import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TYPING_PING_MS, TYPING_VISIBLE_MS, TypingPinger, TypingWatch } from './typing.ts';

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

void test('the first letter pings at once', () => {
	const pinger = new TypingPinger();
	assert.equal(pinger.next('H', 0), 'typing');
});

void test('fast typing pings only once per interval', () => {
	const pinger = new TypingPinger();
	pinger.next('H', 0);
	assert.equal(pinger.next('He', TYPING_PING_MS - 1), null);
	assert.equal(pinger.next('Hey', TYPING_PING_MS), 'typing');
});

void test('steady typing keeps their dots up without a gap', () => {
	const pinger = new TypingPinger();
	const watch = new TypingWatch();
	for (let now = 0; now <= 20_000; now += 700) {
		if (pinger.next('Hey', now) === 'typing') watch.heard(now);
		assert.equal(watch.isTyping(now), true);
	}
});

void test('clearing the box says so straight away', () => {
	const pinger = new TypingPinger();
	pinger.next('Hey', 0);
	assert.equal(pinger.next('', 10), 'idle');
	assert.equal(pinger.next('', 20), null);
});

void test('a box of only spaces never pings', () => {
	const pinger = new TypingPinger();
	assert.equal(pinger.next('   ', 0), null);
});

void test('leaving without having typed sends nothing', () => {
	const pinger = new TypingPinger();
	assert.equal(pinger.stop(), null);
});

void test('typing again after a reset pings at once', () => {
	const pinger = new TypingPinger();
	pinger.next('Hey', 0);
	pinger.reset();
	assert.equal(pinger.next('Hey!', 10), 'typing');
});
