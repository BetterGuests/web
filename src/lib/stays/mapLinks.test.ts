import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appleMapsUrl, googleMapsUrl } from '#lib/stays/mapLinks.ts';

const HOME = { lat: 20.7, lon: -156.45 };
const PLACE = { lat: 20.75, lon: -156.4 };

void test('the Apple Maps link asks for driving directions from the stay to the place', () => {
	const url = new URL(appleMapsUrl(HOME, PLACE));
	assert.equal(url.origin, 'https://maps.apple.com');
	assert.equal(url.searchParams.get('saddr'), '20.7,-156.45');
	assert.equal(url.searchParams.get('daddr'), '20.75,-156.4');
	assert.equal(url.searchParams.get('dirflg'), 'd');
});

void test('the Google Maps link asks for driving directions from the stay to the place', () => {
	const url = new URL(googleMapsUrl(HOME, PLACE));
	assert.equal(url.origin, 'https://www.google.com');
	assert.equal(url.searchParams.get('api'), '1');
	assert.equal(url.searchParams.get('origin'), '20.7,-156.45');
	assert.equal(url.searchParams.get('destination'), '20.75,-156.4');
	assert.equal(url.searchParams.get('travelmode'), 'driving');
});
