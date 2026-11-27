import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bannerLook } from './bannerLook.ts';

void test('a booking request asks the host to review it', () => {
	assert.deepEqual(bannerLook('booking_requested'), {
		icon: '/icons/guests.png',
		action: 'Review'
	});
});

void test('a new message offers a reply', () => {
	assert.equal(bannerLook('message').action, 'Reply');
});

void test('an unknown kind still gets a bell and a view action', () => {
	assert.deepEqual(bannerLook('something_new'), { icon: '/icons/desk-bell.webp', action: 'View' });
});

void test('a host with money waiting is asked to set up payouts', () => {
	assert.equal(bannerLook('payout_setup_needed').action, 'Set up');
});
