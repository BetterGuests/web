import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contributionGrid, GRID_DAYS, yearOfDays } from './contributions.ts';

const days = [
	{ date: '2026-11-03', active: 0 },
	{ date: '2026-11-04', active: 2 },
	{ date: '2026-11-05', active: 8 },
	{ date: '2026-11-06', active: 1 }
];

function run(start: string, length: number) {
	const first = Date.parse(`${start}T00:00:00Z`);
	return Array.from({ length }, (_, index) => ({
		date: new Date(first + index * 86_400_000).toISOString().slice(0, 10),
		active: 0
	}));
}

void test('lays days out in Sunday-first week columns', () => {
	const grid = contributionGrid(days);
	assert.equal(grid.weeks.length, 1);
	assert.deepEqual(
		(grid.weeks[0] ?? []).map((cell) => cell?.date ?? null),
		[null, null, '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', null]
	);
});

void test('scales levels against the busiest day', () => {
	const grid = contributionGrid(days);
	assert.deepEqual(
		(grid.weeks[0] ?? []).slice(2, 6).map((cell) => cell?.level),
		[0, 1, 4, 1]
	);
	assert.equal(grid.total, 11);
	assert.equal(grid.busiest?.date, '2026-11-05');
});

void test('fills a full year ending today even with no data', () => {
	const year = yearOfDays([], '2026-11-25');
	assert.equal(year.length, GRID_DAYS);
	assert.equal(year.at(-1)?.date, '2026-11-25');
	assert.ok(year.every((day) => day.active === 0));
	const grid = contributionGrid(year);
	assert.equal(grid.weeks.length, 53);
	assert.ok(grid.months.length >= 12);
});

void test('keeps counts that fall inside the year', () => {
	const year = yearOfDays(
		[
			{ date: '2026-11-24', active: 3 },
			{ date: '2020-01-01', active: 9 }
		],
		'2026-11-25'
	);
	assert.equal(year.at(-2)?.active, 3);
	assert.equal(
		year.reduce((sum, day) => sum + day.active, 0),
		3
	);
});

void test('labels each month start and drops a crowded first week', () => {
	assert.deepEqual(
		contributionGrid(run('2026-10-28', 14)).months.map((month) => month.label),
		['Nov']
	);
	assert.deepEqual(
		contributionGrid(run('2026-11-25', 40)).months.map((month) => month.label),
		['Dec', 'Jan']
	);
});

void test('handles no data', () => {
	const grid = contributionGrid([]);
	assert.equal(grid.weeks.length, 0);
	assert.equal(grid.busiest, null);
});
