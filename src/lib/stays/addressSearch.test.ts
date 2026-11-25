import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suggestionsFromPhoton } from '#lib/stays/reverseAddress.ts';

const house = {
	geometry: { coordinates: [-111.9936, 33.3056] },
	properties: {
		housenumber: '4128',
		street: 'East Cathedral Rock Drive',
		city: 'Phoenix',
		state: 'Arizona',
		postcode: '85044',
		countrycode: 'us'
	}
};

void test('each suggestion carries a readable label and its map position', () => {
	const [first] = suggestionsFromPhoton({ features: [house] });
	assert.ok(first);
	assert.equal(first.label, '4128 East Cathedral Rock Drive, Phoenix, Arizona, 85044, US');
	assert.equal(first.latitude, 33.3056);
	assert.equal(first.longitude, -111.9936);
	assert.equal(first.address.city, 'Phoenix');
});

void test('results without a street or a position are left out', () => {
	const cityOnly = { ...house, properties: { city: 'Phoenix' } };
	const noPosition = { properties: house.properties };
	assert.deepEqual(suggestionsFromPhoton({ features: [cityOnly, noPosition] }), []);
	assert.deepEqual(suggestionsFromPhoton(null), []);
});

void test('the same address listed twice is shown once', () => {
	assert.equal(suggestionsFromPhoton({ features: [house, house] }).length, 1);
});
