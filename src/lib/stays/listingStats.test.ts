import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BookingStatus } from '#lib/api/bookings.ts';
import { forListing, listingStats, overallRating } from './listingStats.ts';

const stay = (
	id: string,
	status: BookingStatus,
	startsOn: string,
	endsOn: string,
	totalCents = 10000,
	listingId = 'a'
) => ({ id, listingId, status, startsOn, endsOn, totalCents, currency: 'USD' });

void test('is all zeroes with no bookings', () => {
	assert.deepEqual(listingStats([], [], '2026-12-02'), {
		revenueCents: 0,
		pendingCents: 0,
		nightsAhead: 0,
		upcoming: 0,
		requests: 0,
		currency: 'USD'
	});
});

void test('adds revenue for paid stays only', () => {
	const stats = listingStats(
		[
			stay('1', 'completed', '2026-10-01', '2026-10-03', 20000),
			stay('2', 'confirmed', '2026-12-10', '2026-12-12', 30000),
			stay('3', 'cancelled', '2026-12-20', '2026-12-22', 50000),
			stay('4', 'requested', '2026-12-25', '2026-12-27', 70000)
		],
		[],
		'2026-12-02'
	);
	assert.equal(stats.revenueCents, 50000);
	assert.equal(stats.requests, 1);
	assert.equal(stats.upcoming, 1);
});

void test('counts only the nights still to come', () => {
	const stats = listingStats(
		[
			stay('1', 'completed', '2026-11-20', '2026-11-25'),
			stay('2', 'confirmed', '2026-11-30', '2026-12-05'),
			stay('3', 'confirmed', '2026-12-10', '2026-12-12')
		],
		[],
		'2026-12-02'
	);
	assert.equal(stats.nightsAhead, 3 + 2);
});

void test('sums pending payouts for this listing’s bookings only', () => {
	const stats = listingStats(
		[stay('1', 'completed', '2026-11-20', '2026-11-25')],
		[
			{ bookingId: '1', payoutCents: 9000 },
			{ bookingId: 'other', payoutCents: 4000 }
		],
		'2026-12-02'
	);
	assert.equal(stats.pendingCents, 9000);
});

void test('filters bookings by listing', () => {
	const all = [stay('1', 'confirmed', 'x', 'y', 1, 'a'), stay('2', 'confirmed', 'x', 'y', 1, 'b')];
	assert.deepEqual(
		forListing(all, 'b').map((booking) => booking.id),
		['2']
	);
});

void test('weights the overall rating by review count', () => {
	assert.deepEqual(overallRating([]), { count: 0, average: 0 });
	assert.deepEqual(
		overallRating([
			{ count: 3, average: 5 },
			{ count: 1, average: 1 }
		]),
		{ count: 4, average: 4 }
	);
});
