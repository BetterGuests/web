import assert from 'node:assert/strict';
import test from 'node:test';
import { compareWithAirbnb, type ComparedStay } from './airbnbComparison.ts';
import { SAMPLE_NIGHTS } from './stayPricing.ts';
import { NO_RULES, parseStayRules } from './stayRules.ts';
import type { AirbnbPrice, Stay } from './types.ts';

const URL = 'https://www.airbnb.com/rooms/42';
const typed: AirbnbPrice = {
	url: URL,
	nightlyCents: 22000,
	cleaningCents: 9000,
	guestFeeBps: 1000
};

const place = (airbnb?: AirbnbPrice): Stay =>
	({ total: 200 * SAMPLE_NIGHTS, airbnb }) as unknown as Stay;

const calendar = (airbnb: object | undefined, currency = 'USD') =>
	parseStayRules({
		connected: true,
		currency,
		days: [
			{ date: '2027-01-10', night: 'open', price_cents: 20000 },
			{ date: '2027-01-11', night: 'open', price_cents: 30000 },
			{ date: '2027-01-12', night: 'open' }
		],
		airbnb
	});

const hospitable = { url: URL, markup_bps: 1500, direct_markup_bps: 0 };
const twoNights = { startsOn: '2027-01-10', endsOn: '2027-01-12' };

const compare = (changes: Partial<ComparedStay>) =>
	compareWithAirbnb({
		stay: place(),
		rules: calendar(hospitable),
		dates: null,
		nights: 0,
		fullTotal: null,
		...changes
	});

void test('the comparison shows one night before a guest picks dates', () => {
	assert.deepEqual(compare({}), {
		charge: 200,
		airbnbTotal: 230,
		extra: 30,
		perNight: true,
		href: URL
	});
});

void test('picked dates use the price of each night in the host’s calendar', () => {
	const shown = compare({ dates: twoNights, nights: 2 });
	assert.deepEqual(
		[shown?.charge, shown?.airbnbTotal, shown?.extra, shown?.perNight],
		[500, 575, 75, false]
	);
});

void test('a direct markup counts against the saving', () => {
	const rules = calendar({ ...hospitable, direct_markup_bps: 1000 });
	assert.equal(compare({ rules })?.extra, 10);
	assert.equal(compare({ rules: calendar({ ...hospitable, direct_markup_bps: 1500 }) }), null);
});

void test('nothing is shown without a real, higher Airbnb price', () => {
	const unpriced = { startsOn: '2027-01-11', endsOn: '2027-01-13' };
	assert.equal(compare({ dates: unpriced, nights: 2 }), null);
	assert.equal(compare({ rules: calendar({ ...hospitable, markup_bps: 0 }) }), null);
	assert.equal(compare({ rules: calendar(hospitable, 'EUR') }), null);
	assert.equal(compare({ rules: calendar({ ...hospitable, url: 'https://evil.example/' }) }), null);
	assert.equal(compare({ rules: NO_RULES }), null);
});

void test('a price the host typed in works without Hospitable', () => {
	const base = { stay: place(typed), rules: NO_RULES };
	assert.equal(compare(base)?.airbnbTotal, 242);
	assert.equal(compare({ ...base, dates: twoNights, nights: 2 })?.airbnbTotal, 484);
	assert.equal(compare({ ...base, dates: twoNights, nights: 2, fullTotal: 490 })?.airbnbTotal, 583);
});
