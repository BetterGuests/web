import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hostPayoutCopy, toHostPayout, toHostPayouts } from '#lib/stays/hostPayouts.ts';

const reply = (state: string, more: Record<string, unknown> = {}) => ({
	booking_id: 'b1',
	listing_title: 'Red Rock House',
	starts_on: '2026-12-20',
	ends_on: '2026-12-22',
	time_zone: 'America/Phoenix',
	stay_cents: 100_000,
	fee_cents: 10_030,
	payout_cents: 89_970,
	currency: 'usd',
	state,
	due_at: '2026-12-21T23:00:00Z',
	...more
});

const copy = (state: string, more?: Record<string, unknown>) =>
	hostPayoutCopy(toHostPayout(reply(state, more)), '$899.70');

void test('a coming payout says how much and when, in the time zone of the place', () => {
	const { headline, detail } = copy('scheduled');
	assert.equal(headline, 'We will send you $899.70');
	assert.match(detail, /Dec 21.*4:00 PM.*24 hours after check-in/);
});

void test('a sent and a paid payout say when', () => {
	assert.match(copy('sent', { sent_at: '2026-12-21T23:05:00Z' }).detail, /Dec 21.*4:05 PM/);
	assert.match(copy('paid', { paid_at: '2026-12-23T17:00:00Z' }).detail, /Dec 23.*10:00 AM/);
});

void test('only the states a host can fix have a button', () => {
	assert.equal(copy('fix_bank').action, 'Update bank details');
	assert.equal(copy('fix_account').action, 'Continue with Stripe');
	for (const state of [
		'scheduled',
		'preparing',
		'clearing',
		'paused',
		'checking',
		'sent',
		'paid'
	]) {
		assert.equal(copy(state).action, undefined, state);
	}
});

void test('money that is clearing or held is never called failed', () => {
	for (const state of ['clearing', 'paused', 'checking']) {
		const { headline, detail } = copy(state);
		assert.doesNotMatch(`${headline} ${detail}`, /fail/i, state);
	}
});

void test('an unknown state or a missing amount is an error, not a guess', () => {
	assert.throws(() => toHostPayout(reply('lost')));
	assert.throws(() => toHostPayout(reply('sent', { payout_cents: undefined })));
	assert.deepEqual(toHostPayouts({ payouts: [] }), []);
	assert.equal(toHostPayouts({ payouts: [reply('paid')] })[0]?.payoutCents, 89_970);
});
