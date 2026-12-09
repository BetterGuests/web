import assert from 'node:assert/strict';
import test from 'node:test';
import { SAMPLE_NIGHTS, stayCharge, tileFields } from './stayPricing.ts';
import type { Stay } from './types.ts';

const listing = (nightlyCents: number): Stay => ({
	...({
		cardPhotos: [],
		publishedAt: '',
		rating: null,
		reviewCount: 0,
		totalWas: null
	} as unknown as Stay),
	total: (nightlyCents / 100) * SAMPLE_NIGHTS
});

void test('the total a guest sees is the nights only', () => {
	assert.equal(stayCharge(listing(20000), 2), 400);
	assert.equal(stayCharge(listing(9950), 3), 298.5);
	assert.equal(stayCharge(listing(20000), 0), 0);
	assert.equal(tileFields(listing(20000), 0).price, '$600 for 3 nights');
});

void test('a tile shows the discount the guest has earned', () => {
	assert.equal(tileFields(listing(20000), 10).discount, '10% off');
	assert.equal(tileFields(listing(20000), 0).discount, undefined);
});
