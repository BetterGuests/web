import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hideListings, showListings, withoutHidden } from '#lib/stays/hiddenListings.ts';

void test('a listing that could not be deleted comes back in its old place', () => {
	const listings = [{ id: 'one' }, { id: 'two' }, { id: 'three' }];
	hideListings(['one', 'two']);
	assert.deepEqual(withoutHidden(listings), [{ id: 'three' }]);
	showListings(['two']);
	assert.deepEqual(withoutHidden(listings), [{ id: 'two' }, { id: 'three' }]);
});
