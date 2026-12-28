import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	addressDiffers,
	changesBetween,
	chosenPairs,
	firstMatches,
	matchPlace,
	parseSyncOutcomes,
	parseSyncPreview,
	photoPlan,
	syncLabel
} from './pmsSync.ts';

const preview = parseSyncPreview({
	places: [
		{
			id: 'p-1',
			name: 'New name',
			address: '12 Pine Rd, Bend, OR',
			linked_listing_id: 'a',
			details: { description: 'New words', max_guests: 6, nightly_cents: 25000 }
		},
		{ id: 'p-2', name: 'Fir', address: '1 Fir', suggested_listing_id: 'b', details: {} },
		{ id: 'p-3', name: 'Elm', address: '1 Elm', details: {} },
		null
	],
	listings: [
		{
			id: 'a',
			status: 'published',
			address: '12 pine rd., Bend, OR',
			details: { title: 'Old name', description: 'Old words', max_guests: 6, photo_count: 7 }
		}
	]
});

void test('a preview starts from the places already linked or suggested', () => {
	assert.equal(preview.places.length, 3);
	assert.equal(preview.listings[0]?.published, true);
	assert.deepEqual(firstMatches(preview.places), { 'p-1': 'a', 'p-2': 'b', 'p-3': '' });
});

void test('a listing can only be matched to one place at a time', () => {
	const moved = matchPlace(firstMatches(preview.places), 'p-3', 'a');
	assert.deepEqual(moved, { 'p-1': '', 'p-2': 'b', 'p-3': 'a' });
	assert.deepEqual(chosenPairs(moved, ['p-1', 'p-3']), [{ propertyId: 'p-3', listingId: 'a' }]);
	assert.equal(matchPlace(moved, 'p-2', '')['p-1'], '');
});

void test('only what differs and what Hospitable knows is shown as a change', () => {
	const [place] = preview.places;
	const [listing] = preview.listings;
	assert.ok(place && listing);
	assert.deepEqual(changesBetween(listing.details, place.details), [
		{ label: 'Description', before: 'Old words', after: 'New words' },
		{ label: 'Nightly price', before: 'Not set', after: '$250.00' }
	]);
	assert.equal(addressDiffers(listing, place), false);
	assert.equal(addressDiffers({ ...listing, address: '9 Oak' }, place), true);
});

void test('photos stay when Hospitable sends too few', () => {
	assert.match(photoPlan({ photoCount: 7 }, {}), /your 7 stay/);
	assert.match(photoPlan({ photoCount: 7 }, { photoCount: 9 }), /replaced by 9/);
});

void test('results and the button label read plainly', () => {
	assert.deepEqual(parseSyncOutcomes({ results: [{ property_id: 'p-1', listing_id: 'a' }] }), [
		{ propertyId: 'p-1', listingId: 'a', synced: false, photosQueued: 0, message: '' }
	]);
	assert.equal(syncLabel(0), 'Choose a place');
	assert.equal(syncLabel(1), 'Overwrite 1 listing');
	assert.equal(syncLabel(3), 'Overwrite 3 listings');
});
