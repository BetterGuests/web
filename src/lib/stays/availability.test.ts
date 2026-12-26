import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	isUnavailable,
	nextSelection,
	openSelection,
	parseBooked,
	staysClear
} from '#lib/stays/availability.ts';

const day = (date: number) => new Date(2026, 11, date);
const BOOKED = parseBooked({ booked: [{ starts_on: '2026-12-10', ends_on: '2026-12-13' }] });

void test('booked dates are read as local calendar days', () => {
	assert.deepEqual(BOOKED, [{ start: day(10), end: day(13) }]);
});

void test('every booked night is unavailable for check-in', () => {
	for (const date of [10, 11, 12]) {
		assert.equal(isUnavailable(day(date), { start: null, end: null }, BOOKED), true);
	}
});

void test('the checkout morning of another stay is free for check-in', () => {
	assert.equal(isUnavailable(day(13), { start: null, end: null }, BOOKED), false);
});

void test('a guest can check out on the day another stay begins', () => {
	const selection = { start: day(7), end: null };
	assert.equal(isUnavailable(day(10), selection, BOOKED), false);
	assert.deepEqual(nextSelection(day(10), selection, BOOKED), { start: day(7), end: day(10) });
});

void test('the day another stay begins is crossed out once dates are complete', () => {
	assert.equal(isUnavailable(day(10), { start: day(7), end: day(9) }, BOOKED), true);
});

void test('a range can never span a booked night', () => {
	assert.equal(staysClear(day(8), day(15), BOOKED), false);
	assert.deepEqual(nextSelection(day(15), { start: day(8), end: null }, BOOKED), {
		start: day(15),
		end: null
	});
});

void test('picking a booked day changes nothing', () => {
	const selection = { start: day(15), end: null };
	assert.deepEqual(nextSelection(day(11), selection, BOOKED), selection);
});

void test('malformed ranges are ignored', () => {
	assert.deepEqual(
		parseBooked({
			booked: [
				{ starts_on: 'soon', ends_on: '2026-12-13' },
				{ starts_on: '2026-12-13', ends_on: '2026-12-13' }
			]
		}),
		[]
	);
	assert.deepEqual(parseBooked(null), []);
});

const EMPTY = { start: null, end: null };

void test('with nothing selected, no dates are filled in', () => {
	assert.deepEqual(openSelection(EMPTY, BOOKED), EMPTY);
});

void test('a selection that is still open is kept', () => {
	for (const selection of [
		{ start: day(20), end: day(24) },
		{ start: day(20), end: null }
	]) {
		assert.deepEqual(openSelection(selection, BOOKED), selection);
	}
});

void test('a selection that turns out to be booked is cleared', () => {
	for (const selection of [
		{ start: day(9), end: day(12) },
		{ start: day(11), end: null }
	]) {
		assert.deepEqual(openSelection(selection, BOOKED), EMPTY);
	}
});
