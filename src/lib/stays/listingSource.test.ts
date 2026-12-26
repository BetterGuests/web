import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyListingForm, restoreListingForm } from './listingForm.ts';
import { afterImport, isStarted, linkedSystems } from './listingSource.ts';
import type { PmsOutcome } from './pmsImport.ts';

const outcome = (listingId: string): PmsOutcome => ({
	id: `property-${listingId}`,
	title: 'Cedar cabin',
	city: 'Moab',
	state: 'imported',
	listingId,
	photosQueued: 0,
	priceSet: true,
	message: ''
});

void test('only a system that gives us its checkout page counts as linked', () => {
	const found = linkedSystems(
		['hostaway', 'hospitable', 'lodgify', 'guesty', 'ownerrez'].map((provider) => ({
			provider,
			connectedAt: '2026-12-01T00:00:00Z',
			lastImportedAt: null
		}))
	);
	assert.deepEqual(
		found.map(({ system }) => system.id),
		['hospitable']
	);
});

void test('an untouched saved form does not count as started', () => {
	assert.equal(isStarted(restoreListingForm(JSON.stringify(emptyListingForm()))), false);
	assert.equal(isStarted(restoreListingForm(null)), false);
	assert.equal(isStarted({ ...emptyListingForm(), title: 'Cedar cabin' }), true);
});

void test('one imported place opens itself and several open the list', () => {
	assert.deepEqual(afterImport([outcome('a')]), { listingId: 'a' });
	assert.equal(afterImport([outcome('a'), outcome('b')]), 'listings');
	assert.equal(afterImport([outcome('')]), 'listings');
});
