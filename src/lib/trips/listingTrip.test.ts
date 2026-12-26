import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findListingTrip, listingTripStatus, type ListingTrip } from './listingTrip.ts';

const TODAY = '2026-11-29';

const trip: ListingTrip = {
	id: 'trip-1',
	listingId: 'home',
	role: 'guest',
	status: 'requested',
	startsOn: '2026-12-18',
	endsOn: '2026-12-21'
};

const find = (...trips: ListingTrip[]) => findListingTrip(trips, 'home', TODAY);

void test('an open trip at this home is found', () => {
	for (const status of ['requested', 'confirmed'] as const) {
		const open = { ...trip, status };
		assert.equal(find(open), open);
	}
});

void test('trips that are dead, over, elsewhere or hosted are ignored', () => {
	assert.equal(
		find(
			{ ...trip, status: 'cancelled' },
			{ ...trip, status: 'declined' },
			{ ...trip, status: 'completed' },
			{ ...trip, startsOn: '2026-11-20', endsOn: '2026-11-28' },
			{ ...trip, listingId: 'other' },
			{ ...trip, role: 'host' }
		),
		undefined
	);
});

void test('a stay checking out today still counts', () => {
	const leaving: ListingTrip = { ...trip, status: 'confirmed', endsOn: TODAY };
	assert.equal(find(leaving), leaving);
});

void test('the soonest of several trips wins', () => {
	const later = { ...trip, id: 'later', startsOn: '2027-01-04', endsOn: '2027-01-06' };
	assert.equal(find(later, trip), trip);
});

void test('a request waiting on the host says so', () => {
	assert.deepEqual(listingTripStatus(trip), {
		headline: 'Requested',
		action: 'View request'
	});
});

void test('a confirmed stay offers check-in details', () => {
	assert.deepEqual(listingTripStatus({ ...trip, status: 'confirmed' }), {
		headline: 'You’re booked',
		action: 'View check-in details'
	});
});

void test('an approved stay is not called booked while the payment is pending', () => {
	const pending: ListingTrip = { ...trip, status: 'confirmed', payment: 'charging' };
	assert.deepEqual(listingTripStatus(pending), {
		headline: 'Payment pending',
		action: 'View trip'
	});
	assert.equal(listingTripStatus({ ...pending, payment: 'paid' }).headline, 'You’re booked');
});

void test('a trip still being paid for is open and asks the guest to finish', () => {
	const paying: ListingTrip = { ...trip, status: 'awaiting_payment' };
	assert.equal(findListingTrip([paying], paying.listingId, TODAY), paying);
	assert.deepEqual(listingTripStatus(paying), { headline: 'Finish paying', action: 'Continue' });
});
