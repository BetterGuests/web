import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arcDegrees, keysInView } from './view.ts';

const phoenix = { lat: 33.45, lon: -112.07 };
const london = { lat: 51.51, lon: -0.13 };
const sydney = { lat: -33.87, lon: 151.21 };

void test('measures the angle between two places on the globe', () => {
	assert.equal(Math.round(arcDegrees(phoenix, phoenix)), 0);
	assert.equal(Math.round(arcDegrees({ lat: 0, lon: 0 }, { lat: 0, lon: 90 })), 90);
	assert.equal(Math.round(arcDegrees({ lat: 0, lon: -10 }, { lat: 0, lon: 170 })), 180);
});

void test('keeps places inside the open area on the front of the globe', () => {
	const project = (spot: { lat: number; lon: number }) => ({
		x: spot.lon + 200,
		y: 100 - spot.lat
	});
	const keys = keysInView(
		[
			{ key: 'phoenix', spot: phoenix },
			{ key: 'london', spot: london },
			{ key: 'sydney', spot: sydney }
		],
		{ lat: 35, lon: -100 },
		project,
		{ left: 0, top: 0, right: 150, bottom: 200 }
	);
	assert.deepEqual([...keys], ['phoenix']);
});

void test('drops places on the far side even when they project inside the area', () => {
	const keys = keysInView([{ key: 'sydney', spot: sydney }], phoenix, () => ({ x: 10, y: 10 }), {
		left: 0,
		top: 0,
		right: 100,
		bottom: 100
	});
	assert.equal(keys.size, 0);
});
