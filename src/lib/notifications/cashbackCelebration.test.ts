import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickCelebration } from '#lib/notifications/cashbackCelebration.ts';
import type { TripNotification } from '#lib/trips/types.ts';

function note(overrides: Partial<TripNotification>): TripNotification {
	return {
		id: 'n1',
		bookingId: 'b1',
		role: 'guest',
		kind: 'cashback_paid',
		title: 'You got $37.50 back',
		body: '',
		createdAt: '2026-12-01T10:00:00Z',
		read: false,
		...overrides
	};
}

void test('an unread cash back alert is celebrated with its amount', () => {
	assert.deepEqual(pickCelebration([note({})], new Set()), {
		notificationId: 'n1',
		bookingId: 'b1',
		amount: '$37.50',
		hostReviewed: false
	});
});

void test('a review from the host on the same stay is mentioned', () => {
	const items = [note({}), note({ id: 'n2', kind: 'review_published', read: true })];
	assert.equal(pickCelebration(items, new Set())?.hostReviewed, true);
});

void test('a review on another stay is not mentioned', () => {
	const items = [note({}), note({ id: 'n2', kind: 'review_published', bookingId: 'b2' })];
	assert.equal(pickCelebration(items, new Set())?.hostReviewed, false);
});

void test('read, already shown, host and other alerts are skipped', () => {
	assert.equal(pickCelebration([note({ read: true })], new Set()), null);
	assert.equal(pickCelebration([note({})], new Set(['n1'])), null);
	assert.equal(pickCelebration([note({ role: 'host' })], new Set()), null);
	assert.equal(pickCelebration([note({ kind: 'photo_retake' })], new Set()), null);
});

void test('cash back earned during the stay is celebrated too', () => {
	const picked = pickCelebration(
		[note({ kind: 'cashback_earned', title: 'You earned $50.00 back' })],
		new Set()
	);
	assert.equal(picked?.amount, '$50.00');
});
