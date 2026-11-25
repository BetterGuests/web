import assert from 'node:assert/strict';
import { test } from 'node:test';
import { badgeLabel, isFromCounterparty, sectionCounts } from './badges.ts';

const alert = (kind: string, role: 'guest' | 'host', read = false) => ({
	kind,
	role,
	read,
	bookingId: 'b1'
});

void test('unread booking activity is counted on the menu item that handles it', () => {
	const counts = sectionCounts([
		alert('booking_confirmed', 'guest'),
		alert('check_in_open', 'guest'),
		alert('booking_requested', 'host'),
		alert('guest_checked_in', 'host'),
		alert('review_invite', 'guest'),
		alert('review_published', 'host')
	]);
	assert.deepEqual(counts, { trips: 2, dashboard: 2, reviews: 2 });
});

void test('read activity leaves no badge', () => {
	const counts = sectionCounts([alert('booking_confirmed', 'guest', true)]);
	assert.deepEqual(counts, { trips: 0, dashboard: 0, reviews: 0 });
});

void test('large counts are capped so the badge stays small', () => {
	assert.equal(badgeLabel(99), '99');
	assert.equal(badgeLabel(100), '99+');
});

void test('only a message from the other person is announced', () => {
	assert.equal(isFromCounterparty('host', 'guest'), true);
	assert.equal(isFromCounterparty('guest', 'guest'), false);
	assert.equal(isFromCounterparty('system', 'guest'), false);
});
