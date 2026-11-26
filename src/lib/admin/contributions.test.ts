import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contributionGrid } from './contributions.ts';

const days = [
	{ date: '2026-11-03', signIns: 0, joins: 1 },
	{ date: '2026-11-04', signIns: 2, joins: 0 },
	{ date: '2026-11-05', signIns: 8, joins: 0 },
	{ date: '2026-11-06', signIns: 1, joins: 0 }
];

void test('lays days out in Sunday-first week columns', () => {
	const grid = contributionGrid(days, 'signIns');
	assert.equal(grid.weeks.length, 1);
	const week = grid.weeks[0] ?? [];
	assert.deepEqual(
		week.map((cell) => cell?.date ?? null),
		[null, null, '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', null]
	);
});

void test('scales levels against the busiest day', () => {
	const grid = contributionGrid(days, 'signIns');
	assert.deepEqual(
		grid.weeks[0]?.slice(2, 6).map((cell) => cell?.level),
		[0, 1, 4, 1]
	);
	assert.equal(grid.total, 11);
	assert.equal(grid.busiest?.date, '2026-11-05');
});

void test('switches to joins', () => {
	const grid = contributionGrid(days, 'joins');
	assert.equal(grid.total, 1);
	assert.equal(grid.weeks[0]?.[2]?.level, 4);
});

void test('labels each month start and drops a crowded first week', () => {
	const start = Date.parse('2026-10-28T00:00:00Z');
	const grid = contributionGrid(
		Array.from({ length: 14 }, (_, index) => ({
			date: new Date(start + index * 86_400_000).toISOString().slice(0, 10),
			signIns: 0,
			joins: 0
		})),
		'signIns'
	);
	assert.deepEqual(
		grid.months.map((month) => month.label),
		['Nov']
	);
});

void test('handles no data', () => {
	const grid = contributionGrid([], 'signIns');
	assert.equal(grid.weeks.length, 0);
	assert.equal(grid.busiest, null);
});

void test('drops a first-week label that would crowd the next month', () => {
	const start = Date.parse('2026-11-25T00:00:00Z');
	const grid = contributionGrid(
		Array.from({ length: 40 }, (_, index) => ({
			date: new Date(start + index * 86_400_000).toISOString().slice(0, 10),
			signIns: 0,
			joins: 0
		})),
		'signIns'
	);
	assert.deepEqual(
		grid.months.map((month) => month.label),
		['Dec', 'Jan']
	);
});
