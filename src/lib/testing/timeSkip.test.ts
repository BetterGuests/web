import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookingIdIn, offeredStages } from './timeSkip.ts';

const id = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

void test('the skip button follows a booking across the guest and host pages', () => {
	assert.equal(bookingIdIn(`/trips/${id}`), id);
	assert.equal(bookingIdIn(`/trips/${id}/checkout`), id);
	assert.equal(bookingIdIn(`/book/${id}/pay`), id);
	assert.equal(bookingIdIn(`/hosting/reservations/${id}`), id);
	assert.equal(bookingIdIn(`/stays/${id}`), '');
	assert.equal(bookingIdIn('/trips'), '');
});

void test('only the steps the server offers are shown, in stay order', () => {
	assert.deepEqual(
		offeredStages(['payout', 'reviews', 'unknown']).map((stage) => stage.value),
		['reviews', 'payout']
	);
});
