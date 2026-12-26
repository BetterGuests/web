import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
	cityPoints,
	clusterByCountry,
	placeLabel,
	searchMembers,
	type MapMember
} from './userMap.ts';

function member(id: string, city: string, country: string): MapMember {
	return {
		id,
		accountId: id,
		name: id,
		imageUrl: '',
		city,
		country,
		joinedAt: '',
		lastActiveAt: null,
		signIns30d: 0,
		hasHistory: true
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

void test('finds members by name or place, ignoring case and extra spaces', () => {
	const members = [
		{ ...member('a', 'Lisbon', 'PT'), name: 'Ava  Stone' },
		{ ...member('b', 'Austin', 'US'), name: 'Ben' }
	];
	const found = (query: string) => searchMembers(members, query).map((match) => match.id);
	assert.deepEqual(found(' ava stone '), ['a']);
	assert.deepEqual(found('PORTUGAL'), ['a']);
	assert.deepEqual(found('austin'), ['b']);
	assert.deepEqual(found('  '), ['a', 'b']);
	assert.deepEqual(found('nobody'), []);
});

void test('puts each city at its looked-up spot and falls back to the country center', () => {
	const points = cityPoints(
		[
			member('a', 'Phoenix', 'US'),
			member('b', 'phoenix', 'US'),
			member('c', 'Nowhere', 'US'),
			member('d', '', 'PT')
		],
		new Map([['phoenix|US', { lat: 33.45, lon: -112.07 }]])
	);
	assert.deepEqual(
		points.map((point) => [point.key, point.members.length, point.spot.lat]),
		[
			['phoenix|US', 2, 33.45],
			['|PT', 1, 39.5],
			['nowhere|US', 1, 39.5]
		]
	);
});
