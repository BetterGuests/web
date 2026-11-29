import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
	arrivalWords,
	bankWords,
	latestFailed,
	scheduleWords,
	sendsAutomatically,
	statusLabel,
	stayWords
} from './words.ts';

const schedule = (interval: string, weeklyDays: string[] = [], monthlyDays: number[] = []) => ({
	interval,
	weeklyDays,
	monthlyDays
});

const payout = (status: string) => ({ id: 'po', amountCents: 1, arrivesOn: '2026-11-02', status });

void test('the sending sentence follows the schedule Stripe has for the host', () => {
	assert.match(scheduleWords(schedule('daily')), /every business day/);
	assert.match(
		scheduleWords(schedule('weekly', ['monday', 'friday'])),
		/every Monday and Friday\./
	);
	assert.match(
		scheduleWords(schedule('monthly', [], [1, 2, 11, 23])),
		/on the 1st, 2nd, 11th and 23rd of each month/
	);
	assert.match(scheduleWords(schedule('manual')), /off for your account/);
});

void test('an unknown or incomplete schedule promises no day', () => {
	for (const unknown of [schedule(''), schedule('weekly'), schedule('monthly')]) {
		assert.match(scheduleWords(unknown), /the schedule set for your account/);
	}
	assert.equal(sendsAutomatically(schedule('manual')), false);
	assert.equal(sendsAutomatically(schedule('')), false);
	assert.equal(sendsAutomatically(schedule('daily')), true);
});

void test('only a payout that arrived is described as arrived', () => {
	assert.equal(arrivalWords(payout('paid'), 'Mon'), 'Arrived Mon');
	assert.equal(arrivalWords(payout('in_transit'), 'Mon'), 'Expected Mon');
	assert.equal(arrivalWords(payout('failed'), 'Mon'), 'Was due Mon');
	assert.equal(statusLabel('paid'), 'Sent');
	assert.equal(statusLabel('something_new'), 'Processing');
});

void test('a failure is flagged only while it is the newest payout', () => {
	assert.equal(latestFailed([payout('failed'), payout('paid')]), true);
	assert.equal(latestFailed([payout('paid'), payout('failed')]), false);
	assert.equal(latestFailed([]), false);
});

void test('the bank is named when Stripe shares it', () => {
	assert.equal(bankWords({ name: 'First Bank', last4: '6789' }), 'First Bank ending 6789');
	assert.equal(bankWords(null), 'the bank account you gave Stripe');
});

void test('a waiting stay says what it is waiting for', () => {
	const stay = (state: string) => ({
		bookingId: 'b',
		listingTitle: 'Sand House',
		endsOn: '2026-11-27',
		reviewEndsOn: '2026-11-30',
		payoutCents: 1,
		state
	});
	assert.equal(stayWords(stay('in_review'), false, 'Mon'), 'Review closes Mon');
	assert.equal(stayWords(stay('sending'), true, 'Mon'), 'Waiting to be sent');
	assert.equal(stayWords(stay('sending'), false, 'Mon'), 'Waiting for your payout setup');
	assert.match(stayWords(stay('on_hold'), true, 'Mon'), /not counted/);
});
