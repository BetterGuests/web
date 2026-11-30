import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkoutRequest } from './request.ts';

const read = (query: string) => checkoutRequest(new URLSearchParams(query));

void test('a full request is read', () => {
	assert.deepEqual(read('listing=l1&start=2026-12-04&end=2026-12-06&guests=3'), {
		listing: 'l1',
		start: '2026-12-04',
		end: '2026-12-06',
		guests: 3,
		datesWork: true
	});
});

void test('missing, backwards and impossible dates do not work', () => {
	for (const dates of [
		'',
		'start=2026-12-04',
		'start=2026-12-06&end=2026-12-04',
		'start=2026-12-04&end=2026-12-04',
		'start=2026-02-30&end=2026-03-04',
		'start=2026-13-01&end=2026-13-04',
		'start=soon&end=later'
	]) {
		assert.equal(read(`listing=l1&${dates}`).datesWork, false, dates);
	}
});

void test('guests stay within bounds', () => {
	assert.equal(read('guests=0').guests, 1);
	assert.equal(read('guests=900').guests, 50);
	assert.equal(read('guests=many').guests, 1);
});
