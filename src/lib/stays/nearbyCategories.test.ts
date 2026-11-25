import assert from 'node:assert/strict';
import { test } from 'node:test';
import { categoryFor, placesFromResponse } from '#lib/stays/nearbyCategories.ts';

void test('drinks, bar and cocktail words all mean the drinks category', () => {
	for (const word of ['drinks', 'Drinks', 'bar', 'cocktails', 'beer', '  pub  ']) {
		assert.equal(categoryFor(word)?.id, 'drinks', word);
	}
});

void test('a partial word of three or more letters still matches', () => {
	assert.equal(categoryFor('cock')?.id, 'drinks');
	assert.equal(categoryFor('caf')?.id, 'coffee');
});

void test('two letters is too short to be a category', () => {
	assert.equal(categoryFor('ba'), null);
});

void test('a place name is not a category', () => {
	assert.equal(categoryFor('Kihei'), null);
	assert.equal(categoryFor('Kihei Caffe'), null);
});

void test('server places become nearby places with camel case distance', () => {
	const places = placesFromResponse({
		category: 'drinks',
		places: [
			{
				id: 'N42',
				name: 'Tiki Bar',
				detail: 'Bar · Kihei Road',
				lat: 20.71,
				lon: -156.45,
				distance_km: 1.2
			}
		]
	});
	assert.deepEqual(places, [
		{
			id: 'N42',
			name: 'Tiki Bar',
			detail: 'Bar · Kihei Road',
			lat: 20.71,
			lon: -156.45,
			distanceKm: 1.2
		}
	]);
});

void test('a place without an id or a name is dropped', () => {
	const places = placesFromResponse({
		places: [
			{ id: '', name: 'No id', lat: 1, lon: 1 },
			{ id: 'N1', lat: 1, lon: 1 },
			{ id: 'N2', name: 'Ok', lat: 1, lon: 1 }
		]
	});
	assert.deepEqual(
		places.map((place) => place.id),
		['N2']
	);
});

void test('anything that is not a places list gives no places', () => {
	assert.deepEqual(placesFromResponse(null), []);
	assert.deepEqual(placesFromResponse({ places: 'nope' }), []);
});
