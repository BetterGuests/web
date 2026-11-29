import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
	axisMoney,
	buildChart,
	longMonth,
	nearestIndex,
	niceCeiling,
	shortMonth,
	showsMonthLabel
} from './chart.ts';

const frame = { width: 340, height: 200, left: 40, right: 10, top: 20, bottom: 30 };

function months(values: number[]) {
	return values.map((sentCents, index) => ({
		month: `2026-${String(index + 1).padStart(2, '0')}`,
		sentCents
	}));
}

void test('the axis ceiling is a round number at or above the largest month', () => {
	assert.equal(niceCeiling(0), 10_000);
	assert.equal(niceCeiling(10_000), 10_000);
	assert.equal(niceCeiling(10_001), 20_000);
	assert.equal(niceCeiling(230_000), 250_000);
	assert.equal(niceCeiling(900_000), 1_000_000);
});

void test('the line spans the plot and sits zero months on the baseline', () => {
	const chart = buildChart(months([0, 10_000, 5_000]), frame);
	assert.deepEqual(
		chart.points.map((point) => [point.x, point.y]),
		[
			[40, 170],
			[185, 20],
			[330, 95]
		]
	);
	assert.equal(chart.line, 'M40.00 170.00 L185.00 20.00 L330.00 95.00');
	assert.ok(chart.area.endsWith('L330.00 170.00 L40.00 170.00 Z'));
	assert.deepEqual(
		chart.ticks.map((tick) => tick.cents),
		[0, 5_000, 10_000]
	);
});

void test('money taken back out of the bank stays inside the plot below zero', () => {
	const chart = buildChart(months([-4_000, 8_000]), frame);
	for (const point of chart.points) {
		assert.ok(point.y >= frame.top && point.y <= frame.height - frame.bottom);
	}
	assert.equal(chart.ticks[0]?.cents, -10_000);
});

void test('a chart with one month or none does not produce broken numbers', () => {
	assert.equal(buildChart(months([100]), frame).points[0]?.x, 185);
	const empty = buildChart([], frame);
	assert.equal(empty.line, '');
	assert.equal(empty.area, '');
});

void test('pointing anywhere picks the closest month', () => {
	const { points } = buildChart(months([0, 1, 2]), frame);
	assert.equal(nearestIndex(points, -50), 0);
	assert.equal(nearestIndex(points, 200), 1);
	assert.equal(nearestIndex(points, 999), 2);
});

void test('narrow screens thin the month names but always name the latest month', () => {
	const labelled = (width: number) =>
		Array.from({ length: 12 }, (_, index) => index).filter((index) =>
			showsMonthLabel(index, 12, width)
		);
	assert.equal(labelled(600).length, 12);
	assert.deepEqual(labelled(260), [1, 3, 5, 7, 9, 11]);
	assert.equal(labelled(260).at(-1), 11);
});

void test('months and axis money read plainly in any time zone', () => {
	assert.equal(shortMonth('2026-01'), 'Jan');
	assert.equal(longMonth('2025-12'), 'December 2025');
	assert.equal(axisMoney(0, 'usd'), '$0');
	assert.equal(axisMoney(250_000, 'usd'), '$2.5K');
	assert.equal(axisMoney(125_000, 'usd'), '$1.25K');
});
