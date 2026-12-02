import { test } from 'node:test';
import assert from 'node:assert/strict';
import { payoutLines, payoutTitle, payoutWords, readStayPayout, type StayPayout } from './stay.ts';

const money = (cents: number) => `${cents} cents`;

const payout = (changes: Partial<StayPayout> = {}): StayPayout => ({
	currency: 'usd',
	state: 'sent',
	reviewEndsOn: '2026-12-01',
	stayCents: 20000,
	cleaningFeeCents: 0,
	refundedCents: 0,
	feeCents: 1630,
	cashbackCents: 5000,
	payoutCents: 13370,
	...changes
});

void test('a booking without a payout reads as nothing', () => {
	assert.equal(readStayPayout({ payout: null }), null);
	assert.equal(readStayPayout({}), null);
});

void test('the payout is read from the server', () => {
	const read = readStayPayout({
		payout: {
			currency: 'usd',
			state: 'sent',
			review_ends_on: '2026-12-01',
			stay_cents: 20000,
			refunded_cents: 0,
			fee_cents: 1630,
			cashback_cents: 5000,
			payout_cents: 13370
		}
	});
	assert.deepEqual(read, payout());
});

void test('the fee and cash back are subtracted from the stay price', () => {
	assert.deepEqual(payoutLines(payout(), money), [
		{ label: 'Stay price', amount: '20000 cents' },
		{ label: 'Better Guests fee', amount: '−1630 cents' },
		{ label: 'Cash back to your guest', amount: '−5000 cents' }
	]);
});

void test('a refund is subtracted only when there is one', () => {
	const lines = payoutLines(payout({ refundedCents: 4000 }), money);
	assert.deepEqual(lines[1], { label: 'Refunded to your guest', amount: '−4000 cents' });
});

void test('a cleaning fee stay names the fee that goes back to the guest', () => {
	const charged = payout({ cleaningFeeCents: 6000, state: 'upcoming' });
	assert.deepEqual(
		payoutLines(charged, money).map((line) => line.label),
		['Stay price with cleaning fee', 'Better Guests fee', 'Cleaning fee back to your guest']
	);
	assert.match(payoutWords(charged, 'Tue, Dec 1'), /Chore photos can still change the amount/);
});

void test('nothing to subtract shows zero without a minus sign', () => {
	assert.equal(payoutLines(payout({ cashbackCents: 0 }), money)[2]?.amount, '0 cents');
});

void test('only a sent payout drops the word estimated', () => {
	assert.equal(payoutTitle(payout()), 'Your payout');
	assert.equal(payoutTitle(payout({ state: 'in_review' })), 'Estimated payout');
});

void test('each state says where the money is', () => {
	const words = (state: string, payoutCents = 13370) =>
		payoutWords(payout({ state, payoutCents }), 'Tue, Dec 1');
	assert.match(words('upcoming'), /after photo review closes on Tue, Dec 1/);
	assert.match(words('in_review'), /Photo review closes Tue, Dec 1/);
	assert.match(words('sending'), /Waiting to be sent/);
	assert.match(words('awaiting_setup'), /Held until you set up payouts/);
	assert.match(words('on_hold'), /On hold/);
	assert.match(words('sent'), /Sent to your Stripe account/);
	assert.match(words('sent', 0), /Nothing to send/);
	assert.match(words('something_new'), /Not sent yet/);
});
