import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	groupByMacroRegion,
	macroRegionNamed,
	placeAround,
	staysInMacroRegion
} from './macroRegions.ts';

const maui = { location: 'Kihei, HI', coords: { lat: 20.7, lon: -156.4 } };
const denver = { location: 'Denver, Colorado', coords: { lat: 39.7, lon: -105 } };
const tulsa = { location: 'Tulsa, OK', coords: { lat: 36.2, lon: -96 } };

void test('recognizes a home page row name whatever its case', () => {
	assert.equal(macroRegionNamed('west coast'), 'West Coast');
	assert.equal(macroRegionNamed('More places'), 'More places');
});

void test('leaves ordinary place names to the geocoder', () => {
	assert.equal(macroRegionNamed('Tulsa'), null);
	assert.equal(macroRegionNamed(''), null);
});

void test('keeps only the stays the home page row showed', () => {
	assert.deepEqual(staysInMacroRegion([maui, tulsa, denver], 'West Coast'), [maui, denver]);
});

void test('frames every stay in the region', () => {
	assert.deepEqual(placeAround([maui, denver])?.bounds, [-156.4, 20.7, -105, 39.7]);
});

void test('has nowhere to fly when the region is empty', () => {
	assert.equal(placeAround([]), null);
});

void test('puts the row with the most stays first on the home page', () => {
	const groups = groupByMacroRegion([tulsa, maui, denver]);
	assert.deepEqual(
		groups.map((group) => group.name),
		['West Coast', 'East Coast']
	);
});

void test('keeps the usual row order when rows are the same size', () => {
	const groups = groupByMacroRegion([tulsa, maui]);
	assert.deepEqual(
		groups.map((group) => group.name),
		['West Coast', 'East Coast']
	);
});
