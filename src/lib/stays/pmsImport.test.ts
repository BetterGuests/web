import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateListingForm } from './listingForm.ts';
import {
	answerBodies,
	asSentence,
	askedFields,
	candidateNote,
	formFromDraft,
	importLabel,
	inBatches,
	isAnswered,
	needsNoChoice,
	parseCandidates,
	parseOutcomes,
	readyIds,
	selectableIds
} from './pmsImport.ts';

const draft = {
	title: 'Pine cabin',
	description: 'A quiet cabin with a wide porch.',
	address: {
		line1: '1 Pine Road',
		city: 'Bend',
		country_code: 'US',
		latitude: 44.05,
		longitude: -121.31
	},
	type: 'entire_place',
	property_type: '',
	max_guests: 4,
	bedrooms: 0,
	beds: 0,
	bathrooms: 1.5
};

const [asking] = parseCandidates({
	properties: [
		{
			id: '1',
			state: 'needs_details',
			askable: true,
			missing: ['the property type', 'the bed count'],
			photo_count: 2,
			draft
		}
	]
});

void test('only the gaps the server names are asked, and all must be answered', () => {
	assert.ok(asking);
	assert.deepEqual(askedFields(asking), ['propertyType', 'beds']);
	assert.equal(isAnswered(asking, { beds: '2' }), false);
	assert.equal(isAnswered(asking, { beds: '2', propertyType: 'cabin' }), true);
	assert.deepEqual(readyIds([asking]), []);
	assert.equal(candidateNote(asking), 'Missing the property type, the bed count');
});

void test('answers are sent only for the places being imported', () => {
	const answers = { '1': { beds: '2', propertyType: 'cabin' }, '9': { beds: '1' } };
	assert.deepEqual(answerBodies(['1', '2'], answers), {
		'1': { property_type: 'cabin', beds: 2, bathrooms: 0 }
	});
});

void test('finishing by hand keeps what the system knew and never zeroes the required counts', () => {
	assert.ok(asking);
	const form = formFromDraft(asking.draft);
	assert.equal(form.propertyType, 'house');
	assert.equal(form.beds, '1');
	assert.equal(form.bedrooms, '0');
	assert.equal(form.latitude, '44.05');
	assert.equal(validateListingForm(form).ok, true);
});

void test('a place without a pin asks for one', () => {
	assert.ok(asking);
	const unpinned = { ...asking.draft.address, latitude: 0, longitude: 0 };
	const form = formFromDraft({ ...asking.draft, address: unpinned });
	assert.equal(form.latitude, '');
	assert.equal(form.longitude, '');
});

void test('an unknown state from the server reads as failed', () => {
	assert.equal(parseOutcomes({ results: [{ id: '1', state: 'surprise' }] })[0]?.state, 'failed');
});

void test('large imports go in batches of twenty five', () => {
	const ids = Array.from({ length: 52 }, (_, index) => String(index));
	assert.deepEqual(
		inBatches(ids).map((batch) => batch.length),
		[25, 25, 2]
	);
	assert.equal(importLabel(1), 'Import 1 place');
	assert.equal(importLabel(3), 'Import 3 places');
});

void test('a server reason reads as a sentence', () => {
	assert.equal(asSentence('check them and try again'), 'Check them and try again.');
	assert.equal(asSentence('Wait a minute.'), 'Wait a minute.');
});

void test('only a single ready place is imported without asking which', () => {
	assert.ok(asking);
	const ready = { ...asking, id: '2', state: 'ready' as const, askable: false };
	assert.equal(needsNoChoice([ready]), true);
	assert.equal(needsNoChoice([ready, { ...ready, id: '3' }]), false);
	assert.equal(needsNoChoice([asking]), false);
	assert.equal(needsNoChoice([{ ...ready, state: 'already_added' }]), false);
	assert.equal(needsNoChoice([]), false);
});

void test('select all takes ready places and only the answered ones', () => {
	assert.ok(asking);
	const ready = { ...asking, id: '2', state: 'ready' as const, askable: false };
	assert.deepEqual(selectableIds([asking, ready], {}), ['2']);
	const answers = { '1': { beds: '2', propertyType: 'cabin' } };
	assert.deepEqual(selectableIds([asking, ready], answers), ['1', '2']);
});
