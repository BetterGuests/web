import assert from 'node:assert/strict';
import { test } from 'node:test';
import { destinationNamed } from '#lib/stays/destinations.ts';

void test('every common way of typing the Smoky Mountains finds the same area', () => {
	const spellings = [
		'Smoky Mountains',
		'smokey mountains',
		'smokey moutnians',
		'Smoky Mountain',
		'smoky mtns',
		'the Smokies',
		'smokeys',
		'Great Smoky Mountains National Park',
		'Smoky Mountains, TN',
		'  smoky mountains  '
	];
	for (const spelling of spellings) assert.ok(destinationNamed(spelling), spelling);
});

void test('streets, towns and other mountains are left to the place lookup', () => {
	const others = [
		'Smoky Mountains Drive',
		'Smokey Mountains Street',
		'Smoky Hill',
		'Blue Ridge Mountains',
		'Gatlinburg',
		''
	];
	for (const other of others) assert.equal(destinationNamed(other), null, other);
});

void test('the Smoky Mountains area holds the towns guests stay in', () => {
	const bounds = destinationNamed('smoky mountains')?.bounds;
	assert.ok(bounds);
	const [west, south, east, north] = bounds;
	const towns = {
		Gatlinburg: [35.714, -83.51],
		'Pigeon Forge': [35.788, -83.554],
		Sevierville: [35.868, -83.562],
		Townsend: [35.676, -83.756],
		Cosby: [35.785, -83.213],
		'Bryson City': [35.431, -83.449],
		'Maggie Valley': [35.518, -83.098]
	} as const;
	for (const [town, [lat, lon]] of Object.entries(towns)) {
		assert.ok(lat >= south && lat <= north && lon >= west && lon <= east, town);
	}
});
