import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readTripReviews } from './reviewRead.ts';
import type { BookingReviews } from './types.ts';

const written: BookingReviews = {
	listingTitle: 'Cabin',
	role: 'guest',
	subjectName: 'Sam',
	canReview: true
};

const offline = () => Promise.reject(new Error('offline'));

void test('an unfinished stay asks for no reviews', async () => {
	assert.deepEqual(await readTripReviews('checked_in', offline, written), {
		reviews: null,
		failed: false
	});
});

void test('a finished stay returns its reviews', async () => {
	assert.deepEqual(await readTripReviews('completed', () => Promise.resolve(written), null), {
		reviews: written,
		failed: false
	});
});

void test('a failed read is reported and keeps what was already shown', async (t) => {
	t.mock.method(console, 'warn', () => undefined);
	assert.deepEqual(await readTripReviews('completed', offline, written), {
		reviews: written,
		failed: true
	});
	assert.deepEqual(await readTripReviews('completed', offline, null), {
		reviews: null,
		failed: true
	});
});
