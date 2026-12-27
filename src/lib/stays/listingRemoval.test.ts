import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	forgetHostListing,
	readHostListings,
	rememberHostListing
} from '#lib/stays/hostListings.ts';
import {
	alreadyGone,
	backgroundNotice,
	lateRefusalReport,
	outlasts,
	refusalReason,
	refusalReport,
	removalTitle,
	removalWarning,
	removeEach
} from '#lib/stays/listingRemoval.ts';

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

void test('removing several keeps each refused one with its own reason', async () => {
	const refusals: Record<string, { status: number; message: string }> = {
		missing: { status: 404, message: 'listing not found' },
		booked: { status: 409, message: 'a listing with bookings cannot be deleted' },
		offline: { status: 0, message: '' }
	};
	const outcome = await removeEach(
		['booked', 'fine', 'missing', 'offline'],
		(id) => (id in refusals ? Promise.reject(new Error(id)) : Promise.resolve()),
		(error) => refusals[(error as Error).message] ?? { status: 500, message: '' }
	);
	assert.deepEqual(outcome, {
		gone: ['fine', 'missing'],
		kept: [
			{ id: 'booked', reason: 'A listing with bookings cannot be deleted.', final: true },
			{ id: 'offline', reason: 'That did not go through. Try again.', final: false }
		]
	});
});

void test('the confirmation asks a question that fits the count', () => {
	assert.equal(removalTitle(1), 'Delete listing?');
	assert.equal(removalTitle(3), 'Delete 3 listings?');
	assert.match(removalWarning(1), /A listing that is paused/);
	assert.match(removalWarning(3), /these 3 listings.*Listings that are paused/);
});

void test('a single refusal reads as one sentence about that listing', () => {
	assert.equal(
		refusalReport(0, [{ title: 'Cabin', reason: 'A paused listing cannot be deleted.' }]),
		'The listing was not deleted. A paused listing cannot be deleted.'
	);
});

void test('a partial failure counts what went and names what stayed', () => {
	assert.equal(
		refusalReport(2, [
			{ title: 'Cabin', reason: 'A paused listing cannot be deleted.' },
			{ title: '', reason: 'That did not go through. Try again.' }
		]),
		[
			'2 listings deleted. 2 listings were not deleted.',
			'Cabin: A paused listing cannot be deleted.',
			'Untitled listing: That did not go through. Try again.'
		].join('\n')
	);
	assert.equal(
		refusalReport(1, [{ title: 'Cabin', reason: 'A paused listing cannot be deleted.' }]),
		'Listing deleted. One listing was not deleted.\nCabin: A paused listing cannot be deleted.'
	);
});

void test('only work slower than the wait moves to the background', async () => {
	assert.equal(await outlasts(Promise.resolve(), 1000), false);
	assert.equal(await outlasts(new Promise(() => undefined), 5), true);
});

void test('the background notice fits the count', () => {
	assert.equal(backgroundNotice(1).title, 'Still deleting your listing');
	assert.equal(backgroundNotice(4).title, 'Still deleting 4 listings');
});

void test('a refusal that arrives late names the listing', () => {
	const reason = 'A paused listing cannot be deleted.';
	assert.equal(
		lateRefusalReport(0, [{ title: 'Cabin', reason }]),
		`Cabin was not deleted. ${reason}`
	);
	assert.equal(
		lateRefusalReport(1, [{ title: 'Cabin', reason }]),
		`Listing deleted. One listing was not deleted.\nCabin: ${reason}`
	);
});
