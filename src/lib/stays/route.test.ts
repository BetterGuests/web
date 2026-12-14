import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	formatMinutes,
	partialRoute,
	routeBounds,
	routeLine,
	routeMidpoint,
	straightRoute
} from '#lib/stays/route.ts';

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

const close = (actual: number, expected: number) => {
	assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} is not ${expected}`);
};

void test('the midpoint of a straight route is halfway between its ends', () => {
	const middle = routeMidpoint([
		{ lat: 0, lon: 0 },
		{ lat: 0, lon: 2 }
	]);
	close(middle.lat, 0);
	close(middle.lon, 1);
});

void test('the midpoint is halfway by distance, not by point count', () => {
	const middle = routeMidpoint([
		{ lat: 0, lon: 0 },
		{ lat: 0, lon: 0.1 },
		{ lat: 0, lon: 0.2 },
		{ lat: 0, lon: 2 }
	]);
	close(middle.lon, 1);
});

void test('the midpoint of a route that never moves is its start', () => {
	assert.deepEqual(routeMidpoint([HOME, HOME]), HOME);
});

void test('trip times round to whole minutes', () => {
	assert.equal(formatMinutes(89), '1 min');
	assert.equal(formatMinutes(91), '2 min');
});

void test('a very short trip still reads as one minute', () => {
	assert.equal(formatMinutes(4), '1 min');
});

void test('long trips read in hours and minutes', () => {
	assert.equal(formatMinutes(3600), '1 hr');
	assert.equal(formatMinutes(3900), '1 hr 5 min');
});

void test('partialRoute grows from the start along the path', () => {
	const path = [HOME, BEACH, { lat: 20.8, lon: -156.5 }];
	assert.deepEqual(partialRoute(path, 0), [HOME, HOME]);
	assert.deepEqual(partialRoute(path, 1), path);
	const quarter = partialRoute(path, 0.25);
	assert.equal(quarter.length, 2);
	assert.ok(Math.abs((quarter[1]?.lat ?? 0) - (HOME.lat + BEACH.lat) / 2) < 1e-3);
	assert.equal(partialRoute(path, 0.75).length, 3);
});
