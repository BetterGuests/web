import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	forgetHostListing,
	readHostListings,
	rememberHostListing
} from '#lib/stays/hostListings.ts';
import { alreadyGone, refusalReason } from '#lib/stays/listingRemoval.ts';

function memory() {
	const saved = new Map<string, string>();
	return {
		getItem: (key: string) => saved.get(key) ?? null,
		setItem: (key: string, value: string) => {
			saved.set(key, value);
		}
	};
}

void test('a deleted listing leaves the others on the device', () => {
	const storage = memory();
	for (const id of ['one', 'two']) {
		rememberHostListing('user', { id, title: id, city: 'Mesa', published: false }, storage);
	}
	forgetHostListing('user', 'one', storage);
	assert.deepEqual(
		readHostListings('user', storage).map((entry) => entry.id),
		['two']
	);
});

void test('only the server saying the listing is missing counts as already gone', () => {
	assert.equal(alreadyGone({ status: 404, message: 'listing not found' }), true);
	assert.equal(alreadyGone({ status: 404, message: '' }), false);
	assert.equal(alreadyGone({ status: 409, message: 'listing not found' }), false);
});

void test('a server without the delete route is explained in plain words', () => {
	const old = 'This server cannot delete listings yet.';
	assert.equal(refusalReason({ status: 404, message: 'Not Found' }), old);
	assert.equal(refusalReason({ status: 405, message: 'Method Not Allowed' }), old);
});

void test('a real refusal keeps the reason the server gave', () => {
	const reason = 'only a draft with no bookings and no recently withdrawn proof can be deleted';
	assert.equal(refusalReason({ status: 409, message: reason }), reason);
	assert.equal(refusalReason({ status: 0, message: '' }), 'That did not go through. Try again.');
});
