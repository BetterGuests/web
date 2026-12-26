import assert from 'node:assert/strict';
import test from 'node:test';
import { SAMPLE_NIGHTS, airbnbLink, airbnbTotal, stayCharge, tileFields } from './stayPricing.ts';
import { readAirbnb } from './airbnb.ts';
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

void test('the Airbnb total is the nights, cleaning and guest fee the host entered', () => {
	const stay: Stay = {
		...listing(20000),
		airbnb: {
			url: 'https://www.airbnb.com/rooms/42',
			nightlyCents: 22000,
			cleaningCents: 9000,
			guestFeeBps: 1420
		}
	};
	assert.equal(airbnbTotal(stay, 3), 857);
	assert.equal(airbnbTotal(stay, 0), 0);
	assert.equal(airbnbLink(stay), 'https://www.airbnb.com/rooms/42');
});

void test('a stay without Airbnb details shows no comparison', () => {
	assert.equal(airbnbTotal(listing(20000), 3), 0);
	assert.equal(airbnbLink(listing(20000)), '');
});

void test('only a real Airbnb room link is read from the listing', () => {
	const sent = {
		url: 'https://www.airbnb.com/rooms/42',
		nightly_cents: 100,
		cleaning_cents: 0,
		guest_fee_bps: 0
	};
	assert.equal(readAirbnb(sent)?.url, 'https://www.airbnb.com/rooms/42');
	assert.equal(readAirbnb({ ...sent, url: 'https://evil.example/rooms/42' }), undefined);
	assert.equal(readAirbnb({ ...sent, nightly_cents: 0 }), undefined);
	assert.equal(readAirbnb(null), undefined);
});
