import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pendingCents, readPayoutActivity } from './activity.ts';

void test('pending money is everything not yet in the bank', () => {
	const activity = readPayoutActivity({
		has_account: true,
		currency: 'usd',
		available_cents: 100,
		clearing_cents: 2000,
		on_the_way_cents: 30,
		sent_cents: 999,
		stays_cents: 5000,
		stays: [
			{
				booking_id: 'b1',
				listing_title: 'Sand House',
				ends_on: '2026-11-27',
				review_ends_on: '2026-11-30',
				payout_cents: 5000,
				state: 'in_review'
			}
		],
		months: [{ month: '2026-11', sent_cents: 999 }],
		earnings: [
			{
				month: '2026-11',
				revenue_cents: 20000,
				fee_cents: 1630,
				cashback_cents: 5000,
				earned_cents: 13370
			}
		],
		recent: [{ id: 'po_1', amount_cents: 999, arrives_on: '2026-11-02', status: 'paid' }],
		schedule: { interval: 'weekly', weekly_days: ['friday'], monthly_days: [] },
		bank: { name: 'First Bank', last4: '6789' }
	});
	assert.equal(pendingCents(activity), 7130);
	assert.deepEqual(activity.earnings, [
		{
			month: '2026-11',
			revenueCents: 20000,
			feeCents: 1630,
			cashbackCents: 5000,
			earnedCents: 13370
		}
	]);
	assert.equal(activity.stays[0]?.reviewEndsOn, '2026-11-30');
	assert.deepEqual(activity.months, [{ month: '2026-11', sentCents: 999 }]);
	assert.equal(activity.recent[0]?.arrivesOn, '2026-11-02');
	assert.deepEqual(activity.schedule.weeklyDays, ['friday']);
	assert.deepEqual(activity.bank, { name: 'First Bank', last4: '6789' });
});

void test('a missing bank and missing lists read as empty', () => {
	const activity = readPayoutActivity({ bank: null });
	assert.equal(activity.bank, null);
	assert.deepEqual(activity.months, []);
	assert.deepEqual(activity.recent, []);
	assert.deepEqual(activity.stays, []);
	assert.equal(pendingCents(activity), 0);
});

void test('money taken back lowers what is pending, even below zero', () => {
	assert.equal(
		pendingCents(readPayoutActivity({ available_cents: -500, clearing_cents: 200 })),
		-300
	);
});
