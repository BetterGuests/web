import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	emptyState,
	parseBounds,
	readSearchResult,
	searchQuery,
	type DestinationResult
} from './destinationSearch.ts';

// The shape GET /api/v1/listings/search returned for "Smokey Mountains" from the
// local server on 1 December 2026 (one listing kept).
const smokies = {
	status: 'ok',
	destination: {
		id: 'great-smoky-mountains',
		name: 'Great Smoky Mountains',
		label: 'Great Smoky Mountains, Tennessee and North Carolina',
		kind: 'national_park',
		source: 'catalog',
		center: { lat: 35.63, lon: -83.51 },
		bounds: { west: -84.0138923, south: 35.4269005, east: -82.9980412, north: 35.8413927 }
	},
	listings: [
		{
			id: 'fa10345e-5b9f-42b4-9d1b-826845999ba4',
			title: 'Skyline Pool Lodge',
			location: { city: 'Gatlinburg', region: 'Tennessee', latitude: 35.77, longitude: -83.36 },
			max_guests: 8,
			beds: 2,
			created_at: '2026-12-01T06:36:03Z'
		}
	],
	counts: { in_area: 4, fit_guests: 4, matching: 4 }
};

void test('reads the server answer, destination bounds and homes', () => {
	const result = readSearchResult(smokies);
	assert.equal(result.status, 'ok');
	const { destination } = result;
	assert.ok(destination);
	assert.equal(destination.id, 'great-smoky-mountains');
	assert.deepEqual(destination.bounds, { ...smokies.destination.bounds });
	assert.equal(result.listings.length, 1);
	assert.deepEqual(result.counts, { inArea: 4, fitGuests: 4, matching: 4 });
});

void test('an unknown status or missing destination never breaks the page', () => {
	const result = readSearchResult({ status: 'something_new', listings: null });
	assert.equal(result.status, 'ok');
	assert.equal(result.destination, null);
	assert.deepEqual(result.listings, []);
});

void test('builds the request from the place, guests and exact dates', () => {
	const query = searchQuery({
		where: '  Smokey Mountains ',
		guests: 3,
		checkIn: new Date(2027, 0, 8),
		checkOut: new Date(2027, 0, 10)
	});
	assert.equal(query, 'q=Smokey+Mountains&guests=3&check_in=2027-01-08&check_out=2027-01-10');
});

void test('search this area sends the map box and not the place', () => {
	const query = searchQuery({
		where: 'Smokey Mountains',
		bbox: { west: -83.7, south: 35.6, east: -83.2, north: 35.95 }
	});
	assert.equal(query, 'bbox=-83.7000%2C35.6000%2C-83.2000%2C35.9500');
});

void test('half a date range is not sent', () => {
	assert.equal(searchQuery({ where: 'Gatlinburg', checkIn: new Date(2027, 0, 8) }), 'q=Gatlinburg');
});

void test('map boxes from the address bar are checked', () => {
	assert.deepEqual(parseBounds('-83.7,35.6,-83.2,35.95'), {
		west: -83.7,
		south: 35.6,
		east: -83.2,
		north: 35.95
	});
	for (const bad of ['', '1,2,3', '-80,40,-90,30', 'a,b,c,d', '-200,0,0,10']) {
		assert.equal(parseBounds(bad), null, bad);
	}
});

void test('each empty result says why', () => {
	const counts = { inArea: 4, fitGuests: 0, matching: 0 };
	const result = (status: DestinationResult['status']) => ({
		status,
		destination: readSearchResult(smokies).destination,
		counts,
		suggestions: []
	});
	const titles = (
		[
			'too_many_guests',
			'unavailable_for_dates',
			'no_listings_in_area',
			'unknown_destination',
			'geocoder_unavailable'
		] as const
	).map((status) => emptyState(result(status), 'Smokey Mountains', false).title);
	assert.equal(new Set(titles).size, titles.length, 'every status has its own message');
	assert.equal(emptyState(result('too_many_guests'), '', false).action, 'fewer_guests');
	assert.equal(emptyState(result('unavailable_for_dates'), '', false).action, 'clear_dates');
	assert.equal(emptyState(result('ok'), '', true).action, 'clear_filters');
	assert.match(
		emptyState(result('unknown_destination'), 'Atlantis Bay', false).title,
		/Atlantis Bay/
	);
});
