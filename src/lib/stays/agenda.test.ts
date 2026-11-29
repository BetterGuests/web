import assert from 'node:assert/strict';
import { test } from 'node:test';
import { busyDays, dayAgenda, nextBusyDay, weekDayCount, weekIndex, weekStart } from './agenda.ts';
import type { BookingStatus } from '#lib/api/bookings.ts';

const TODAY = '2026-11-28';

const stay = (
	id: string,
	startsOn: string,
	endsOn: string,
	status: BookingStatus = 'confirmed'
) => ({ id, status, startsOn, endsOn });

const ids = (stays: { id: string }[]) => stays.map((entry) => entry.id);

void test('sorts the chosen day into arriving, leaving and staying', () => {
	const agenda = dayAgenda(
		[
			stay('staying', '2026-11-26', '2026-12-02'),
			stay('leaving', '2026-11-25', TODAY),
			stay('arriving', TODAY, '2026-11-30')
		],
		TODAY
	);
	assert.deepEqual(ids(agenda.arriving), ['arriving']);
	assert.deepEqual(ids(agenda.leaving), ['leaving']);
	assert.deepEqual(ids(agenda.staying), ['staying']);
});

void test('shows a request on its first night but never as staying or leaving', () => {
	const request = [stay('asking', TODAY, '2026-11-30', 'requested')];
	assert.deepEqual(ids(dayAgenda(request, TODAY).arriving), ['asking']);
	assert.deepEqual(dayAgenda(request, '2026-11-29').staying, []);
	assert.deepEqual(dayAgenda(request, '2026-11-30').leaving, []);
});

void test('leaves cancelled and declined stays out', () => {
	const bookings = [
		stay('a', TODAY, '2026-11-30', 'cancelled'),
		stay('b', TODAY, '2026-11-30', 'declined')
	];
	assert.deepEqual(dayAgenda(bookings, TODAY).arriving, []);
	assert.equal(busyDays(bookings).size, 0);
});

void test('marks arrival and checkout days', () => {
	assert.deepEqual([...busyDays([stay('a', TODAY, '2026-11-30')])], [TODAY, '2026-11-30']);
});

void test('finds the next day with an arrival or checkout', () => {
	const bookings = [stay('a', '2026-12-04', '2026-12-06')];
	assert.equal(nextBusyDay(bookings, TODAY), '2026-12-04');
	assert.equal(nextBusyDay(bookings, '2026-12-06'), undefined);
});

void test('rounds the day strip up to whole weeks', () => {
	assert.equal(weekDayCount(TODAY, TODAY), 7);
	assert.equal(weekDayCount(TODAY, '2026-12-05'), 14);
});

void test('counts weeks from today', () => {
	assert.equal(weekIndex(TODAY, '2026-12-04'), 0);
	assert.equal(weekIndex(TODAY, '2026-12-05'), 1);
	assert.equal(weekStart(TODAY, 1), '2026-12-05');
});
