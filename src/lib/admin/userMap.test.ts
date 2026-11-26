import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clusterByCountry, placeLabel, type MapMember } from './userMap.ts';

function member(id: string, city: string, country: string): MapMember {
	return {
		id,
		name: id,
		imageUrl: '',
		city,
		country,
		joinedAt: '',
		lastActiveAt: null,
		signIns30d: 0
	};
}

void test('groups members by country code and orders the biggest first', () => {
	const clusters = clusterByCountry([
		member('a', 'Lisbon', 'PT'),
		member('b', 'Austin', 'US'),
		member('c', 'Denver', 'US'),
		member('d', 'Austin', 'us')
	]);
	assert.deepEqual(
		clusters.map((cluster) => [cluster.code, cluster.members.length]),
		[
			['US', 3],
			['PT', 1]
		]
	);
	assert.deepEqual(clusters[0]?.cities, ['Austin', 'Denver']);
});

void test('accepts full country names from Clerk', () => {
	const clusters = clusterByCountry([member('a', 'Paris', 'France')]);
	assert.equal(clusters[0]?.code, 'FR');
});

void test('leaves members without a known country off the map', () => {
	assert.equal(clusterByCountry([member('a', '', ''), member('b', 'Nowhere', 'ZZ')]).length, 0);
});

void test('labels a place with city and country name', () => {
	assert.equal(placeLabel(member('a', 'Lisbon', 'PT')), 'Lisbon, Portugal');
	assert.equal(placeLabel(member('a', '', '')), 'Unknown');
});
