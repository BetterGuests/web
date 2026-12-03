import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doorCodeCoverage, firstSavedGuide } from './autoMessageCoverage.ts';

const listings = [
	{ id: 'a', title: 'Beach house' },
	{ id: 'b', title: 'Cabin' },
	{ id: 'c', title: 'Loft' }
];

void test('listings without a saved door code are named', () => {
	const coverage = doorCodeCoverage(listings, [
		{ entryCode: '4821', saved: true },
		{ entryCode: '  ', saved: true },
		null
	]);
	assert.equal(coverage.total, 3);
	assert.deepEqual(
		coverage.missing.map((listing) => listing.id),
		['b', 'c']
	);
});

void test('every listing with a code leaves nothing missing', () => {
	const coverage = doorCodeCoverage(listings.slice(0, 1), [{ entryCode: '1', saved: true }]);
	assert.equal(coverage.missing.length, 0);
});

void test('the preview uses the first guide the host actually saved', () => {
	const guides = [null, { saved: false }, { saved: true, id: 'x' }, { saved: true, id: 'y' }];
	assert.equal(firstSavedGuide(guides)?.saved, true);
	assert.equal((firstSavedGuide(guides) as { id?: string }).id, 'x');
	assert.equal(firstSavedGuide([null, { saved: false }]), null);
});
