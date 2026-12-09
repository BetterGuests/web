import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	STACK_ZOOM,
	centroid,
	markerCount,
	nearbyPoints,
	nearestTo,
	separates,
	spreadZoom,
	stackOffsets
} from './spreadZoom.ts';

const view = { width: 1000, height: 700 };
const bounds = { minZoom: 2, maxZoom: 18 };
const homes = [
	{ id: 'a', lat: 40.7, lon: -74.0 },
	{ id: 'b', lat: 40.71, lon: -74.01 },
	{ id: 'c', lat: 40.72, lon: -73.99 },
	{ id: 'd', lat: 40.8, lon: -73.9 }
];

void test('clumped homes split as the camera zooms in', () => {
	const center = { lat: 40.74, lon: -73.97 };
	assert.equal(markerCount(homes, center, 4, view), 1);
	assert.ok(markerCount(homes, center, 11, view) > 1);
});

void test('spreadZoom picks a zoom that shows every home apart', () => {
	const center = { lat: 40.74, lon: -73.97 };
	const zoom = spreadZoom(homes, center, view, bounds);
	assert.equal(markerCount(homes, center, zoom, view), homes.length);
	assert.ok(zoom < 14);
});

void test('spreadZoom does not zoom past the homes into empty map', () => {
	const center = { lat: 40.74, lon: -73.97 };
	const zoom = spreadZoom(homes, center, view, bounds);
	assert.ok(markerCount(homes, center, zoom, view) >= markerCount(homes, center, 18, view));
});

const sameBuilding = [
	{ id: 'a', lat: 25.7617, lon: -80.1918 },
	{ id: 'b', lat: 25.7617, lon: -80.1918 }
];

void test('homes that can never split are reached in one zoom', () => {
	const center = { lat: 25.7617, lon: -80.1918 };
	assert.equal(separates(sameBuilding, 18), false);
	assert.equal(spreadZoom(sameBuilding, center, view, { minZoom: 6, maxZoom: 18 }), STACK_ZOOM);
});

void test('homes that can never split never zoom back out', () => {
	const center = { lat: 25.7617, lon: -80.1918 };
	assert.equal(spreadZoom(sameBuilding, center, view, { minZoom: 17, maxZoom: 18 }), 17);
});

void test('homes that can split are told apart from stacked ones', () => {
	assert.equal(separates(homes, 18), true);
});

void test('stackOffsets fans pins evenly around the shared spot', () => {
	assert.deepEqual(stackOffsets(['b', 'a']), [
		['a', -20],
		['b', 20]
	]);
});

void test('nearbyPoints, centroid and nearestTo', () => {
	const far = { id: 'z', lat: 34, lon: -118 };
	const all = [...homes, far];
	assert.equal(nearbyPoints(all, { lat: 40.7, lon: -74 }).length, homes.length);
	assert.equal(nearestTo(all, { lat: 34.1, lon: -118.1 })?.id, 'z');
	assert.equal(centroid([]), null);
	assert.deepEqual(
		centroid([
			{ lat: 0, lon: 0 },
			{ lat: 2, lon: 4 }
		]),
		{ lat: 1, lon: 2 }
	);
});
