import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	defaultSelection,
	isUnavailable,
	nextSelection,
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

void test('with nothing selected, one night starts tomorrow', () => {
	assert.deepEqual(defaultSelection(EMPTY, day(1), BOOKED, 1), { start: day(2), end: day(3) });
});

void test('the default night skips every booked night', () => {
	assert.deepEqual(defaultSelection(EMPTY, day(9), BOOKED, 1), { start: day(13), end: day(14) });
});

void test('the default night can end on the day another stay begins', () => {
	assert.deepEqual(defaultSelection(EMPTY, day(8), BOOKED, 1), { start: day(9), end: day(10) });
});

void test('a selection that is still open is kept', () => {
	for (const selection of [
		{ start: day(20), end: day(24) },
		{ start: day(20), end: null }
	]) {
		assert.deepEqual(defaultSelection(selection, day(1), BOOKED, 1), selection);
	}
});

void test('a selection that turns out to be booked is replaced', () => {
	for (const selection of [
		{ start: day(9), end: day(12) },
		{ start: day(11), end: null }
	]) {
		assert.deepEqual(defaultSelection(selection, day(1), BOOKED, 1), {
			start: day(2),
			end: day(3)
		});
	}
});

void test('nothing is selected when no night is open', () => {
	const always = [{ start: day(1), end: new Date(2030, 0, 1) }];
	assert.deepEqual(defaultSelection(EMPTY, day(1), always, 1), EMPTY);
});

void test('the default stay lasts the minimum number of nights', () => {
	assert.deepEqual(defaultSelection(EMPTY, day(1), BOOKED, 3), { start: day(2), end: day(5) });
});

void test('a gap shorter than the minimum stay is skipped', () => {
	assert.deepEqual(defaultSelection(EMPTY, day(7), BOOKED, 3), { start: day(13), end: day(16) });
});

void test('a minimum below one still selects a night', () => {
	assert.deepEqual(defaultSelection(EMPTY, day(1), BOOKED, 0), { start: day(2), end: day(3) });
});
