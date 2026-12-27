import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	SAVED_COPY_MAX_AGE_MS,
	isCacheableRead,
	isFreshEnough,
	savedCopyKey,
	shouldUseSavedCopy
} from './readCachePolicy.ts';

void test('listings, conversations, trips and host pages are kept for offline use', () => {
	for (const path of [
		'/api/v1/listings',
		'/api/v1/listings/abc',
		'/api/v1/conversations',
		'/api/v1/conversations/abc/messages?before=2026-11-25T00:00:00Z',
		'/api/v1/bookings',
		'/api/v1/notifications',
		'/api/v1/hosting/listings'
	]) {
		assert.equal(isCacheableRead('GET', path), true, path);
	}
});

void test('money, identity and admin reads are never written to the browser', () => {
	for (const path of [
		'/api/v1/verification/status',
		'/api/v1/admin/listings',
		'/api/v1/compliance/age',
		'/api/v1/hosting/payments',
		'/api/v1/hosting/payments/application',
		'/api/v1/hosting/site-bookings'
	]) {
		assert.equal(isCacheableRead('GET', path), false, path);
	}
});

void test('only reads are cached', () => {
	assert.equal(isCacheableRead('POST', '/api/v1/conversations'), false);
	assert.equal(isCacheableRead('DELETE', '/api/v1/conversations/a/messages/b'), false);
});

void test('a path that only starts with the same letters is not cached', () => {
	assert.equal(isCacheableRead('GET', '/api/v1/listingsadmin'), false);
});

void test('the saved copy stands in for outages, not for refusals', () => {
	for (const status of [0, 408, 429, 500, 502, 503]) {
		assert.equal(shouldUseSavedCopy(status), true, String(status));
	}
	for (const status of [400, 401, 403, 404, 409]) {
		assert.equal(shouldUseSavedCopy(status), false, String(status));
	}
});

void test('copies older than two weeks are not shown', () => {
	assert.equal(isFreshEnough(0, SAVED_COPY_MAX_AGE_MS), true);
	assert.equal(isFreshEnough(0, SAVED_COPY_MAX_AGE_MS + 1), false);
});

void test('each account gets its own saved copies', () => {
	assert.notEqual(
		savedCopyKey('user_a', '/api/v1/bookings'),
		savedCopyKey('user_b', '/api/v1/bookings')
	);
	assert.equal(
		savedCopyKey('guest', '/api/v1/listings?city=Phoenix'),
		'https://saved-reads.invalid/guest/api/v1/listings?city=Phoenix'
	);
});
