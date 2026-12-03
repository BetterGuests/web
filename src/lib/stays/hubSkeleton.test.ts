import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hubSkeletonView } from './hubSkeleton.ts';

void test('the requests page gets its own skeleton', () => {
	assert.equal(hubSkeletonView('/hosting/requests', {}), 'requests');
});

void test('params pick reservation and listing skeletons', () => {
	assert.equal(
		hubSkeletonView('/hosting/reservations/[bookingId]', { bookingId: 'b1' }),
		'reservation'
	);
	assert.equal(hubSkeletonView('/hosting/listings/[listingId]', { listingId: 'l1' }), 'listing');
});

void test('everything else falls back to the overview', () => {
	assert.equal(hubSkeletonView('/hosting', {}), 'overview');
	assert.equal(hubSkeletonView(null, {}), 'overview');
});
