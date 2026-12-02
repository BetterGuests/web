import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hostSummary, pastMonth } from './hostSummary.ts';
import type { BookingStatus } from '#lib/api/bookings.ts';

const stay = (status: BookingStatus, startsOn: string, endsOn: string, totalCents = 10000) => ({
	status,
	startsOn,
	endsOn,
	totalCents,
	currency: 'USD'
});

void test('is all zeroes with no bookings', () => {
	assert.deepEqual(hostSummary([], '2026-11-27'), {
		requests: 0,
		upcoming: 0,
		bookedCents: 0,
		currency: 'USD'
	});
});

void test('adds only paid stays that start in the current month', () => {
	const summary = hostSummary(
		[
			stay('confirmed', '2026-11-02', '2026-11-04', 20000),
			stay('completed', '2026-11-30', '2026-12-02', 5000),
			stay('confirmed', '2026-12-01', '2026-12-03', 70000),
			stay('requested', '2026-11-28', '2026-11-29', 90000),
			stay('cancelled', '2026-11-10', '2026-11-12', 90000)
		],
		'2026-11-27'
	);
	assert.equal(summary.bookedCents, 25000);
});

void test('counts requests and the stays still to come', () => {
	const summary = hostSummary(
		[
			stay('requested', '2026-12-05', '2026-12-06'),
			stay('confirmed', '2026-12-01', '2026-12-03'),
			stay('pending', '2026-12-08', '2026-12-09'),
			stay('confirmed', '2026-11-01', '2026-11-03')
		],
		'2026-11-27'
	);
	assert.equal(summary.requests, 1);
	assert.equal(summary.upcoming, 2);
});

void test('past month adds paid stays that started in the last 30 days, across months', () => {
	const result = pastMonth(
		[
			stay('confirmed', '2026-11-10', '2026-11-12', 20000),
			stay('completed', '2026-12-01', '2026-12-03', 5000),
			stay('confirmed', '2026-11-01', '2026-11-03', 99999),
			stay('confirmed', '2026-12-05', '2026-12-07', 99999),
			stay('requested', '2026-11-20', '2026-11-22', 99999)
		],
		'2026-12-01'
	);
	assert.deepEqual(result, { bookedCents: 25000, currency: 'USD' });
});
