import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_PILLS, globePills, spreadOffsets, type PillListing } from './globePills.ts';

const listing = (over: Partial<PillListing>): PillListing => ({
	id: 'a',
	title: 'Cabin',
	city: 'Cosby',
	lat: 35.8,
	lon: -83.3,
	nightly: 300,
	image: '',
	...over
});

void test('neighbouring places share one pill priced at the cheapest stay', () => {
	const pills = globePills([
		listing({ id: 'dear', nightly: 459 }),
		listing({ id: 'cheap', nightly: 225, lon: -83.7 }),
		listing({ id: 'far', nightly: 522, lat: 26.2, lon: -80.1 })
	]);
	assert.deepEqual(
		pills.map(({ id, nightly, count }) => ({ id, nightly, count })),
		[
			{ id: 'cheap', nightly: 225, count: 2 },
			{ id: 'far', nightly: 522, count: 1 }
		]
	);
});

void test('test listings, unpriced stays and unplaced stays never reach the public globe', () => {
	const hidden = [
		listing({ title: 'Test listing' }),
		listing({ nightly: 0 }),
		listing({ lat: 0, lon: 0 })
	];
	assert.deepEqual(globePills(hidden), []);
});

void test('a title that merely contains the letters of test still shows', () => {
	assert.equal(globePills([listing({ title: 'Contest Winner Cottage' })]).length, 1);
});

void test('pills that would cover each other move to the nearest clear spot', () => {
	const points = [
		{ x: 0, y: 0 },
		{ x: 10, y: 5 },
		{ x: 400, y: 0 },
		{ x: 0, y: 2 }
	];
	const offsets = spreadOffsets(points);
	assert.deepEqual(offsets[0], [0, 0]);
	assert.deepEqual(offsets[2], [0, 0]);
	const placed = points.map((point, index) => ({
		x: point.x + (offsets[index]?.[0] ?? 0),
		y: point.y + (offsets[index]?.[1] ?? 0)
	}));
	for (const [index, pill] of placed.entries()) {
		for (const other of placed.slice(index + 1)) {
			assert.ok(Math.abs(pill.x - other.x) >= 100 || Math.abs(pill.y - other.y) >= 42);
		}
	}
	for (const [dx, dy] of offsets) assert.ok(Math.hypot(dx, dy) <= 100);
});

void test('only a few places show, picked far apart', () => {
	const row = [0, 2, 4, 6, 8, 40].map((step) =>
		listing({ id: String(step), lon: -120 + step, nightly: 100 + step })
	);
	const shown = globePills(row).map((pill) => pill.id);
	assert.equal(shown.length, MAX_PILLS);
	assert.ok(shown.includes('0') && shown.includes('40'));
});
