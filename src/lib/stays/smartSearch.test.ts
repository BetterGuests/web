import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	filterKey,
	filtersFromParams,
	isDescription,
	resultParams,
	toInterpretation,
	unmatchedNotice
} from './smartSearch.ts';
import { guestsFromText, whenFromText } from './searchText.ts';
import { DEFAULT_FILTERS } from './stayFilters.ts';

const answer = (fields: Record<string, unknown> = {}) =>
	toInterpretation({ stay_type: 'any', ...fields });

void test('place names are searched as typed', () => {
	for (const place of [
		'',
		'Austin',
		'Lake Tahoe, CA',
		'Great Smoky Mountains',
		'Kill Devil Hills',
		'Pigeon Forge, Tennessee',
		'Poolesville'
	]) {
		assert.equal(isDescription(place), false, place);
	}
});

void test('a described trip goes to smart search', () => {
	for (const text of [
		'cabin in Gatlinburg',
		'Austin for 4',
		'house with a pool',
		'somewhere by the beach in Florida where we can relax',
		'Tahoe next weekend'
	]) {
		assert.equal(isDescription(text), true, text);
	}
});

void test('the answer becomes the search the map already reads', () => {
	const params = new URLSearchParams(
		resultParams(
			answer({
				place: 'Gatlinburg, TN',
				check_in: '2026-12-11',
				check_out: '2026-12-13',
				adults: 4,
				children: 2,
				pets: 1,
				max_nightly_usd: 200,
				property_type: 'cabin',
				amenities: ['hot_tub', 'outdoor_pool']
			})
		)
	);
	assert.equal(params.get('where'), 'Gatlinburg, TN');
	assert.equal(params.get('dates'), 'Dec 11 – Dec 13');
	assert.equal(params.get('guests'), '6 guests, 1 pet');
	assert.deepEqual(filtersFromParams(params), {
		guests: 6,
		minNightly: 0,
		maxNightly: 200,
		type: 'Any',
		propertyType: 'Cabin',
		amenities: ['hot_tub', 'pool', 'pets']
	});
	assert.equal(whenFromText(params.get('dates') ?? '', new Date(2026, 10, 30)).end?.getDate(), 13);
	assert.equal(guestsFromText(params.get('guests') ?? '').pets, 1);
});

void test('a flexible trip reads back as flexible', () => {
	const params = new URLSearchParams(
		resultParams(answer({ flexible_length: 'week', flexible_months: [3, 4] }))
	);
	assert.equal(params.get('dates'), 'A week in Mar, Apr');
	const when = whenFromText(params.get('dates') ?? '', new Date(2026, 10, 30));
	assert.deepEqual(when.anyMonths, [2, 3]);
});

void test('settings the guest did not mention stay out of the address', () => {
	assert.deepEqual(resultParams(answer({ place: 'Austin', adults: 1 })), [
		['where', 'Austin'],
		['guests', '1 guest']
	]);
});

void test('an address without filter settings gives the default filters', () => {
	assert.deepEqual(filtersFromParams(new URLSearchParams('where=Austin')), DEFAULT_FILTERS);
});

void test('junk in the address is ignored', () => {
	const params = new URLSearchParams('sleeps=-3&max=lots&type=castle&kind=igloo');
	assert.deepEqual(filtersFromParams(params), DEFAULT_FILTERS);
});

void test('changing only the place keeps the filter key', () => {
	assert.equal(
		filterKey(new URLSearchParams('where=Austin')),
		filterKey(new URLSearchParams('where=Waco'))
	);
});

void test('wishes we cannot filter are named', () => {
	assert.equal(unmatchedNotice(['quiet', 'near the beach']), 'Not filtered: quiet, near the beach');
	assert.equal(unmatchedNotice([]), '');
});
