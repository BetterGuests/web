import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detailsFills, filledShare, mediaFills, publishFills } from '#lib/stays/listingBar.ts';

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

void test('the publish section fills only once the listing is live', () => {
	assert.deepEqual(publishFills(true, false), [1, 1, 0]);
	assert.deepEqual(publishFills(true, true), [1, 1, 1]);
});

void test('a listing missing photos or price leaves that section open', () => {
	assert.deepEqual(publishFills(false, false), [1, 0, 0]);
});

void test('a step with nothing to fill adds no share', () => {
	assert.equal(filledShare({}, [], {}), 0);
});
