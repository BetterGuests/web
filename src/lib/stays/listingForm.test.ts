import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	LISTING_STEPS,
	emptyListingForm,
	firstStepWithErrors,
	stepErrors,
	restoreListingForm,
	validateListingForm,
	type ListingForm,
	type ListingStep
} from './listingForm.ts';

const filled = (changes: Partial<ListingForm> = {}): ListingForm => ({
	...emptyListingForm(),
	line1: ' 12 Orchard Lane ',
	city: 'Portland',
	countryCode: 'us',
	latitude: '45.52',
	longitude: '-122.68',
	title: 'Quiet garden house',
	description: 'A bright two room house with a garden out back.',
	...changes
});

const errorKeys = (form: ListingForm) => {
	const result = validateListingForm(form);
	return result.ok ? [] : Object.keys(result.errors);
};

void test('a complete form becomes the request the server expects', () => {
	const result = validateListingForm(filled());
	assert.ok(result.ok);
	assert.equal(result.body.address.line1, '12 Orchard Lane');
	assert.equal(result.body.address.country_code, 'US');
	assert.equal(result.body.address.latitude, 45.52);
	assert.equal(result.body.property_type, 'house');
	assert.equal(result.body.max_guests, 2);
	assert.equal(result.body.minimum_age_to_book, 18);
});

void test('a blank map position is refused instead of becoming zero', () => {
	assert.deepEqual(errorKeys(filled({ latitude: '', longitude: ' ' })), ['latitude', 'longitude']);
});

void test('zero is a valid coordinate when typed', () => {
	assert.deepEqual(errorKeys(filled({ latitude: '0', longitude: '0' })), []);
});

void test('limits match the server rules', () => {
	const cases: [Partial<ListingForm>, keyof ListingForm][] = [
		[{ title: 'abc' }, 'title'],
		[{ title: 'a'.repeat(121) }, 'title'],
		[{ description: 'too short' }, 'description'],
		[{ line1: '  ' }, 'line1'],
		[{ city: '' }, 'city'],
		[{ countryCode: 'USA' }, 'countryCode'],
		[{ latitude: '91' }, 'latitude'],
		[{ longitude: 'east' }, 'longitude'],
		[{ maxGuests: '0' }, 'maxGuests'],
		[{ maxGuests: '2.5' }, 'maxGuests'],
		[{ minimumAge: '17' }, 'minimumAge'],
		[{ bedrooms: '-1' }, 'bedrooms'],
		[{ beds: '0' }, 'beds'],
		[{ bathrooms: '0' }, 'bathrooms'],
		[{ bathrooms: '1.25' }, 'bathrooms'],
		[{ type: 'castle' }, 'type'],
		[{ propertyType: 'tent' }, 'propertyType']
	];
	for (const [changes, key] of cases) {
		assert.deepEqual(errorKeys(filled(changes)), [key], JSON.stringify(changes));
	}
});

void test('a studio with half a bathroom is allowed', () => {
	assert.deepEqual(errorKeys(filled({ bedrooms: '0', bathrooms: '0.5' })), []);
});

void test('title length counts bytes the way the server does', () => {
	assert.deepEqual(errorKeys(filled({ title: 'é'.repeat(61) })), ['title']);
});

void test('a saved form is restored and unknown or broken data is ignored', () => {
	const saved = JSON.stringify({ title: 'Loft', beds: 4, extra: 'x' });
	assert.deepEqual(restoreListingForm(saved), { ...emptyListingForm(), title: 'Loft' });
	assert.deepEqual(restoreListingForm('{broken'), emptyListingForm());
	assert.deepEqual(restoreListingForm(null), emptyListingForm());
});

const stepNamed = (id: ListingStep['id']): ListingStep => {
	const step = LISTING_STEPS.find((entry) => entry.id === id);
	assert.ok(step);
	return step;
};

void test('listing starts with the property system, then the type, then the space', () => {
	assert.deepEqual(
		LISTING_STEPS.map((step) => step.id),
		['pms', 'place', 'access', 'address', 'space', 'story']
	);
});

void test('every form field belongs to exactly one step', () => {
	const grouped = LISTING_STEPS.flatMap((step) => step.fields);
	assert.deepEqual([...grouped].sort(), Object.keys(emptyListingForm()).sort());
});

void test('a step only reports problems with its own fields', () => {
	const form = filled({ city: '', title: '' });
	const place = stepNamed('place');
	const address = stepNamed('address');
	assert.deepEqual(Object.keys(stepErrors(form, address)), ['city']);
	assert.deepEqual(stepErrors(form, place), {});
});

void test('a failed submit returns to the earliest step with a problem', () => {
	assert.equal(
		firstStepWithErrors({ title: 'x', latitude: 'x' }),
		LISTING_STEPS.indexOf(stepNamed('address'))
	);
	assert.equal(firstStepWithErrors({}), -1);
});
