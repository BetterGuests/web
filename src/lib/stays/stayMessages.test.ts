import assert from 'node:assert/strict';
import test from 'node:test';
import { STAY_MOMENTS, savedFor, startingDraft } from './stayMessages.ts';

const [checkIn, checkOut] = STAY_MOMENTS;

void test('a welcome message does not count as the check-in message', () => {
	assert.ok(checkIn);
	assert.equal(savedFor(checkIn, [{ trigger: 'booking_confirmed' }]), undefined);
	assert.ok(savedFor(checkIn, [{ trigger: 'check_in_day' }]));
});

void test('a message with no suggestion starts blank at the right time', () => {
	assert.ok(checkOut);
	const draft = startingDraft(checkOut, []);
	assert.equal(draft.trigger, 'check_out_eve');
	assert.equal(draft.body, '');
});
