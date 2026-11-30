import assert from 'node:assert/strict';
import { test } from 'node:test';
import { freeCancellationNote } from './freeCancellation.ts';

const TODAY = new Date(2026, 10, 29, 15, 30);

void test('names the day five days before check-in', () => {
	assert.deepEqual(freeCancellationNote(new Date(2026, 11, 16), TODAY), {
		lead: 'Free cancellation until',
		strong: 'December 11',
		compact: 'Dec 11'
	});
});

void test('keeps the date while at least one whole day is left', () => {
	assert.equal(freeCancellationNote(new Date(2026, 11, 5), TODAY).strong, 'November 30');
});

void test('falls back to the four hour window once the date has arrived', () => {
	assert.deepEqual(freeCancellationNote(new Date(2026, 11, 4), TODAY), {
		lead: 'Free cancellation for',
		strong: '4 hours after approval',
		compact: '4 hours after approval'
	});
});
