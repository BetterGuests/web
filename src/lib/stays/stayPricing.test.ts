import assert from 'node:assert/strict';
import test from 'node:test';
import { SAMPLE_NIGHTS, stayCharge, tileFields } from './stayPricing.ts';
import type { Stay } from './types.ts';

const listing = (nightlyCents: number, cleaningFeeCents: number): Stay => ({
	...({
		cardPhotos: [],
		publishedAt: '',
		rating: null,
		reviewCount: 0,
		totalWas: null
	} as unknown as Stay),
	total: (nightlyCents / 100) * SAMPLE_NIGHTS,
	cleaningFee: cleaningFeeCents / 100
});

void test('the total a guest sees includes the cleaning fee once', () => {
	assert.equal(stayCharge(listing(20000, 6000), 2), 460);
	assert.equal(stayCharge(listing(9950, 4550), 3), 344);
	assert.equal(stayCharge(listing(20000, 6000), 0), 0);
	assert.equal(tileFields(listing(20000, 6000)).price, '$660 for 3 nights with cleaning fee');
});

void test('a stay without a cleaning fee is priced as before', () => {
	assert.equal(stayCharge(listing(20000, 0), 2), 400);
	assert.equal(tileFields(listing(20000, 0)).price, '$600 for 3 nights');
});
