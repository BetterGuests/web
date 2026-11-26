import assert from 'node:assert/strict';
import { test } from 'node:test';
import { freshEvents, inCategory, mergeFeed, type TeamEvent } from './feed.ts';
import type { MapMember } from './userMap.ts';

const guest: MapMember = {
	id: 'user_ava',
	accountId: 'acct-ava',
	name: 'Ava',
	imageUrl: '',
	city: 'Austin',
	country: 'US',
	joinedAt: '2026-11-01T00:00:00Z',
	lastActiveAt: null,
	signIns30d: 0
};

const payment: TeamEvent = {
	kind: 'payment_succeeded',
	at: '2026-11-25T10:00:00Z',
	refId: 'pay-1',
	listingId: 'listing-1',
	listingTitle: 'Beach Breeze Inn',
	city: 'Pompano Beach',
	spot: { lat: 26.2, lon: -80.1 },
	amountCents: 40000,
	currency: 'usd',
	guestAccountId: 'acct-ava',
	detail: ''
};

const places = {
	spotOf: () => ({ lat: 30.3, lon: -97.7 }),
	keyOf: () => 'austin|US',
	placeOf: () => 'Austin, United States'
};

void test('merges team and Clerk events newest first', () => {
	const feed = mergeFeed(
		[payment],
		[
			{
				kind: 'joined',
				at: '2026-11-25T11:00:00Z',
				memberId: 'user_ava',
				name: 'Ava',
				city: 'Austin',
				country: 'US',
				device: '',
				browser: ''
			}
		],
		[guest],
		places
	);
	assert.deepEqual(
		feed.map((event) => event.kind),
		['joined', 'payment_succeeded']
	);
});

void test('draws a payment from the guest city to the home', () => {
	const [event] = mergeFeed([payment], [], [guest], places);
	assert.ok(event);
	assert.deepEqual(event.from, { lat: 30.3, lon: -97.7 });
	assert.deepEqual(event.spot, { lat: 26.2, lon: -80.1 });
	assert.equal(event.detail, '$400.00');
});

void test('filters by category', () => {
	const [event] = mergeFeed([payment], [], [guest], places);
	assert.ok(event);
	assert.equal(inCategory(event, 'payments'), true);
	assert.equal(inCategory(event, 'members'), false);
	assert.equal(inCategory(event, 'all'), true);
});

void test('only treats unseen events as new', () => {
	const later = { ...payment, refId: 'pay-2' };
	assert.deepEqual(
		freshEvents([payment], [payment, later]).map((event) => event.refId),
		['pay-2']
	);
});
