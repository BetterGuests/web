import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isGateOn, isLinkOffered, isOpenWhileLocked, isShareableWhileLocked } from './gate.ts';
import { hasPass, isRightPassword, passFor } from '../server/pass.ts';

void test('production stays locked when no password is configured', () => {
	assert.equal(isGateOn({ dev: false, password: '', setting: '' }), true);
	assert.equal(isRightPassword('', ''), false);
	assert.equal(hasPass(passFor(''), ''), false);
});

void test('local development is open until a password is configured', () => {
	assert.equal(isGateOn({ dev: true, password: '', setting: '' }), false);
	assert.equal(isGateOn({ dev: true, password: 'secret', setting: '' }), true);
});

void test('only the exact off setting launches the site', () => {
	assert.equal(isGateOn({ dev: false, password: 'secret', setting: ' OFF ' }), false);
	assert.equal(isGateOn({ dev: false, password: 'secret', setting: 'false' }), true);
});

void test('locked visitors reach only sign up, the sign in return, the app consent page, the game and legal pages', () => {
	for (const path of [
		'/early-access',
		'/sign-in/sso-callback',
		'/oauth/consent',
		'/play',
		'/play/rooms',
		'/play/rooms/AB23CD',
		'/play/rooms/AB23CD/result',
		'/privacy',
		'/terms'
	]) {
		assert.equal(isOpenWhileLocked(path), true, path);
	}
	for (const path of [
		'/',
		'/map',
		'/sign-in',
		'/design',
		'/early-access/x',
		'/oauth/consent/x',
		'/play/x',
		'/play/rooms/AB23CD/x',
		'/oauth'
	]) {
		assert.equal(isOpenWhileLocked(path), false, path);
	}
});

void test('changing the password revokes earlier passes', () => {
	assert.equal(hasPass(passFor('old'), 'old'), true);
	assert.equal(hasPass(passFor('old'), 'new'), false);
	assert.equal(hasPass(undefined, 'new'), false);
});

void test('a gated site offers only links that lead somewhere past no gate', () => {
	for (const path of ['/map', '/trips', '/account', '/help', '/hosting']) {
		assert.equal(isLinkOffered(path, true), false, path);
		assert.equal(isLinkOffered(path, false), true, path);
	}
	assert.equal(isLinkOffered('/privacy', true), true);
});

void test('a locked site answers a shared listing link without opening the listing page', () => {
	assert.equal(isShareableWhileLocked('/stays/abc'), true);
	assert.equal(isOpenWhileLocked('/stays/abc'), false);
	for (const path of ['/stays', '/stays/', '/stays/abc/edit', '/map', '/request']) {
		assert.equal(isShareableWhileLocked(path), false, path);
	}
});
