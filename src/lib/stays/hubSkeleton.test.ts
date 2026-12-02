import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hubSkeletonIsWide, hubSkeletonView } from './hubSkeleton.ts';

void test('wide pages get their own skeleton', () => {
	assert.equal(hubSkeletonView('/hosting/payouts', {}), 'payouts');
	assert.equal(hubSkeletonView('/hosting/reviews', {}), 'reviews');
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

void test('only payouts and reviews drop the rail', () => {
	assert.equal(hubSkeletonIsWide('payouts'), true);
	assert.equal(hubSkeletonIsWide('reviews'), true);
	assert.equal(hubSkeletonIsWide('requests'), false);
	assert.equal(hubSkeletonIsWide('overview'), false);
});
