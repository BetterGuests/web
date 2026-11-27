import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	forgetHostListing,
	readHostListings,
	rememberHostListing
} from '#lib/stays/hostListings.ts';
import { alreadyGone, refusalReason, removeEach } from '#lib/stays/listingRemoval.ts';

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

void test('a real refusal reads the reason the server gave as a sentence', () => {
	assert.equal(
		refusalReason({ status: 409, message: 'a paused listing cannot be deleted' }),
		'A paused listing cannot be deleted.'
	);
	assert.equal(
		refusalReason({ status: 409, message: 'Already a sentence.' }),
		'Already a sentence.'
	);
	assert.equal(refusalReason({ status: 0, message: '' }), 'That did not go through. Try again.');
});

void test('removing several keeps the refused one and counts an already deleted one as gone', async () => {
	const refusals: Record<string, { status: number; message: string }> = {
		missing: { status: 404, message: 'listing not found' },
		booked: { status: 409, message: 'listing has bookings' }
	};
	const outcome = await removeEach(
		['fine', 'missing', 'booked'],
		(id) => (id in refusals ? Promise.reject(new Error(id)) : Promise.resolve()),
		(error) => refusals[(error as Error).message] ?? { status: 0, message: '' }
	);
	assert.deepEqual(outcome, {
		gone: ['fine', 'missing'],
		kept: ['booked'],
		reason: 'Listing has bookings.'
	});
});
