import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOpenAbroad, visitorFrom } from './region.ts';

void test('the United States and its territories are served', () => {
	for (const code of ['US', 'us', ' US ', 'PR', 'GU', 'VI', 'AS', 'MP']) {
		assert.equal(visitorFrom(code).waitlisted, false, code);
	}
});

void test('other countries, Tor and unknown locations are waitlisted', () => {
	for (const code of ['CA', 'MX', 'GB', 'fr', 'T1', 'XX']) {
		assert.equal(visitorFrom(code).waitlisted, true, code);
	}
});

void test('a request without the Cloudflare header is served', () => {
	for (const header of [null, '', '  ']) {
		assert.deepEqual(visitorFrom(header), { country: '', waitlisted: false });
	}
});

void test('only the waitlist, the game and legal pages stay open abroad', () => {
	for (const path of ['/waitlist', '/play', '/privacy', '/terms', '/cookies']) {
		assert.equal(isOpenAbroad(path), true, path);
	}
	for (const path of [
		'/',
		'/help',
		'/map',
		'/sign-in',
		'/stays/1',
		'/privacy/extra',
		'/waitlist/extra',
		'/constructor'
	]) {
		assert.equal(isOpenAbroad(path), false, path);
	}
});
