import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findListingTrip, listingTripStatus, type ListingTrip } from './listingTrip.ts';

const TODAY = '2026-11-29';

const trip: ListingTrip = {
	id: 'trip-1',
	listingId: 'home',
	role: 'guest',
	status: 'requested',
	paymentStatus: 'authorized',
	startsOn: '2026-12-18',
	endsOn: '2026-12-21'
};

const find = (...trips: ListingTrip[]) => findListingTrip(trips, 'home', TODAY);

void test('an open trip at this home is found', () => {
	for (const status of ['requested', 'pending', 'confirmed'] as const) {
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
		headline: 'Awaiting request',
		action: 'View request'
	});
});

void test('a confirmed stay offers check-in details', () => {
	assert.deepEqual(listingTripStatus({ ...trip, status: 'confirmed' }), {
		headline: 'You’re booked',
		action: 'View check-in details'
	});
});

void test('an approved stay asks for payment only while it is unpaid', () => {
	const approved: ListingTrip = { ...trip, status: 'pending' };
	assert.equal(
		listingTripStatus({ ...approved, paymentStatus: 'requires_payment_method' }).action,
		'Pay to confirm'
	);
	assert.equal(
		listingTripStatus({ ...approved, paymentStatus: 'succeeded' }).headline,
		'Confirming payment'
	);
});
