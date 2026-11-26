import assert from 'node:assert/strict';
import { test } from 'node:test';
import { redirectOutcome } from './redirectReturn.ts';

const outcome = (query: string, pending: string | null = 'booking-1') =>
	redirectOutcome(new URLSearchParams(query), 'booking-1', pending);

void test('a visit without a provider redirect changes nothing', () => {
	assert.equal(outcome(''), 'none');
});

void test('an approved or still processing pay later return keeps the booking', () => {
	assert.equal(outcome('redirect_status=succeeded'), 'secured');
	assert.equal(outcome('redirect_status=processing'), 'secured');
});

void test('a refused or cancelled pay later return gives the dates back', () => {
	assert.equal(outcome('redirect_status=failed'), 'abandoned');
});

void test('a link someone else made cannot give a booking away', () => {
	assert.equal(outcome('redirect_status=failed', null), 'none');
	assert.equal(outcome('redirect_status=failed', 'booking-2'), 'none');
});
