import assert from 'node:assert/strict';
import { test } from 'node:test';
import { draftsToPublish, publishDrafts, publishSummary } from './publishDrafts.ts';

const place = (id: string, published = false) => ({ id, title: id, city: 'Bend', published });

void test('live places and places still copying photos are left out', () => {
	const copies = [
		{ listingId: 'copying', total: 5, saved: 2, done: false },
		{ listingId: 'copied', total: 5, saved: 5, done: true }
	];
	const listings = [place('live', true), place('copying'), place('copied'), place('older')];
	assert.deepEqual(
		draftsToPublish(listings, copies).map(({ id }) => id),
		['copied', 'older']
	);
});

void test('one place that is refused does not stop the rest', async () => {
	const refusal = new Error('no price');
	const started: string[] = [];
	const result = await publishDrafts(
		[place('a'), place('b'), place('c')],
		(id) => (id === 'b' ? Promise.reject(refusal) : Promise.resolve()),
		(listing, done) => started.push(`${done} ${listing.id}`)
	);
	assert.deepEqual(result, {
		published: ['a', 'c'],
		failures: [{ listing: place('b'), error: refusal }]
	});
	assert.deepEqual(started, ['0 a', '1 b', '2 c']);
});

void test('the summary gives the reason only when it is the same for all', () => {
	const price = 'set a nightly price before publishing';
	assert.equal(publishSummary(15, []), '15 places published.');
	assert.equal(
		publishSummary(14, [price]),
		`14 places published. 1 place not published: ${price}.`
	);
	assert.equal(publishSummary(0, [price, 'add photos']), '2 places not published.');
});
