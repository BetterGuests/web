import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leadingBlanks, monthDays, shiftMonth, todayBoard } from './hostDashboard.ts';
import type { BookingStatus } from '#lib/api/bookings.ts';

const stay = (status: BookingStatus, startsOn: string, endsOn: string) => ({
	status,
	startsOn,
	endsOn
});

void test('sorts paid stays into arriving, staying and leaving', () => {
	const arriving = stay('confirmed', '2026-11-25', '2026-11-28');
	const staying = stay('confirmed', '2026-11-23', '2026-11-27');
	const leaving = stay('completed', '2026-11-20', '2026-11-25');
	const board = todayBoard([arriving, staying, leaving], '2026-11-25');
	assert.deepEqual(board.arriving, [arriving]);
	assert.deepEqual(board.staying, [staying]);
	assert.deepEqual(board.leaving, [leaving]);
	assert.deepEqual(board.upcoming, []);
});

void test('never shows a requested or cancelled stay as arriving', () => {
	const board = todayBoard(
		[
			stay('requested', '2026-11-25', '2026-11-28'),
			stay('cancelled', '2026-11-25', '2026-11-28'),
			stay('declined', '2026-12-01', '2026-12-03')
		],
		'2026-11-25'
	);
	assert.deepEqual(board.arriving, []);
	assert.deepEqual(board.upcoming, []);
});

void test('leaves the checkout day free', () => {
	const days = monthDays({ year: 2026, index: 10 }, [
		stay('confirmed', '2026-11-10', '2026-11-12')
	]);
	assert.deepEqual(
		days.slice(9, 12).map((day) => day.state),
		['booked', 'booked', 'free']
	);
});

void test('shows requests as held and lets a paid stay win the day', () => {
	const days = monthDays({ year: 2026, index: 10 }, [
		stay('requested', '2026-11-01', '2026-11-03'),
		stay('confirmed', '2026-11-02', '2026-11-03')
	]);
	assert.deepEqual(
		days.slice(0, 2).map((day) => day.state),
		['held', 'booked']
	);
});

void test('covers a stay that starts in the previous month', () => {
	const days = monthDays({ year: 2026, index: 11 }, [
		stay('confirmed', '2026-11-29', '2026-12-02')
	]);
	assert.equal(days[0]?.state, 'booked');
	assert.equal(days.length, 31);
});

void test('moves across a year boundary', () => {
	assert.deepEqual(shiftMonth({ year: 2026, index: 11 }, 1), { year: 2027, index: 0 });
	assert.equal(leadingBlanks({ year: 2026, index: 10 }), 0);
});

void test('a synced date shows as blocked unless we have a booking on it', () => {
	const days = monthDays(
		{ year: 2027, index: 0 },
		[{ status: 'confirmed', startsOn: '2027-01-02', endsOn: '2027-01-03' }],
		[{ startsOn: '2027-01-02', endsOn: '2027-01-05' }]
	);
	assert.deepEqual(
		days.slice(0, 5).map((day) => day.state),
		['free', 'booked', 'blocked', 'blocked', 'free']
	);
});
