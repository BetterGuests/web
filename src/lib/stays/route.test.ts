import assert from 'node:assert/strict';
import { test } from 'node:test';
import { routeBounds, routeLine, straightRoute } from '#lib/stays/route.ts';

const HOME = { lat: 20.7, lon: -156.4 };
const BEACH = { lat: 20.75, lon: -156.45 };

void test('bounds cover both endpoints regardless of order', () => {
	assert.deepEqual(routeBounds([HOME, BEACH]), [
		[-156.45, 20.7],
		[-156.4, 20.75]
	]);
	assert.deepEqual(routeBounds([BEACH, HOME]), routeBounds([HOME, BEACH]));
});

void test('bounds grow to include a road that bows outside the straight line', () => {
	const detour = { lat: 20.8, lon: -156.3 };
	assert.deepEqual(routeBounds([HOME, detour, BEACH]), [
		[-156.45, 20.7],
		[-156.3, 20.8]
	]);
});

void test('a straight route is the two endpoints', () => {
	assert.deepEqual(straightRoute(HOME, BEACH), [HOME, BEACH]);
});

void test('the line feature uses longitude then latitude', () => {
	const line = routeLine([HOME, BEACH]);
	assert.equal(line.type, 'FeatureCollection');
	assert.deepEqual(line.features[0]?.geometry.coordinates, [
		[-156.4, 20.7],
		[-156.45, 20.75]
	]);
});
