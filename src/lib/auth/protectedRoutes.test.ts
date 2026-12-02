import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isMembersOnly, signInPromptFor } from './protectedRoutes.ts';

void test('private pages and their children ask for sign in', () => {
	for (const path of [
		'/trips',
		'/trips/abc/checkout',
		'/reviews/abc',
		'/notifications',
		'/book/abc/pay',
		'/hosting/requests',
		'/admin/property-proofs',
		'/verify',
		'/confirm-age'
	]) {
		assert.ok(signInPromptFor(path), path);
	}
});

void test('public pages stay open', () => {
	for (const path of ['/', '/stays/abc', '/map', '/users/abc', '/checkout', '/sign-in']) {
		assert.equal(signInPromptFor(path), null, path);
	}
});

void test('a path that only shares leading letters is not protected', () => {
	assert.equal(signInPromptFor('/tripsy'), null);
	assert.equal(signInPromptFor('/booking-terms'), null);
});

void test('profile, messages and wishlists are closed to signed out visitors', () => {
	assert.ok(isMembersOnly('/account'));
	assert.ok(isMembersOnly('/messages'));
	assert.ok(isMembersOnly('/messages/abc'));
	assert.ok(isMembersOnly('/saved/abc'));
	assert.equal(isMembersOnly('/'), false);
	assert.equal(isMembersOnly('/users/abc'), false);
	assert.equal(isMembersOnly('/accounting'), false);
});
