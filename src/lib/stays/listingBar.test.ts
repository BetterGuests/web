import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detailsFills, filledShare, mediaFills, proofFills } from '#lib/stays/listingBar.ts';

void test('the first section fills one step at a time', () => {
	assert.deepEqual(detailsFills(0, 5, 1), [0.2, 0, 0]);
	assert.deepEqual(detailsFills(4, 5, 1), [1, 0, 0]);
});

void test('the section creeps forward as fields in a step are completed', () => {
	assert.deepEqual(detailsFills(1, 5, 0), [0.2, 0, 0]);
	assert.deepEqual(detailsFills(1, 5, 0.5), [0.3, 0, 0]);
});

void test('only filled fields without errors count toward a step', () => {
	const form = { city: 'Mesa', line1: '  ', region: 'AZ', postalCode: '' };
	const fields = ['city', 'line1', 'region', 'postalCode'] as const;
	assert.equal(filledShare(form, fields, {}), 0.5);
	assert.equal(filledShare(form, fields, { region: 'That is too long.' }), 0.25);
});

void test('photos and price each fill half of the second section', () => {
	assert.deepEqual(mediaFills(0, 0), [1, 0, 0]);
	assert.deepEqual(mediaFills(2, 0), [1, 0.2, 0]);
	assert.deepEqual(mediaFills(5, 0), [1, 0.5, 0]);
	assert.deepEqual(mediaFills(0, 9900), [1, 0.5, 0]);
	assert.deepEqual(mediaFills(9, 9900), [1, 1, 0]);
});

void test('an approved proof leaves room until the listing is published', () => {
	assert.deepEqual(proofFills(true, null, false), [1, 1, 0]);
	assert.deepEqual(proofFills(true, 'rejected', false), [1, 1, 0]);
	assert.deepEqual(proofFills(true, 'submitted', false), [1, 1, 0.5]);
	assert.deepEqual(proofFills(true, 'approved', false), [1, 1, 0.75]);
	assert.deepEqual(proofFills(true, 'approved', true), [1, 1, 1]);
});

void test('a proof sent before photos and price leaves that section open', () => {
	assert.deepEqual(proofFills(false, 'submitted', false), [1, 0, 0.5]);
});
