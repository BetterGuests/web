import assert from 'node:assert/strict';
import test from 'node:test';
import type { PublicProfile } from '../api/publicProfile.ts';
import { accountView, isAccountId } from './profileView.ts';
import type { Stay } from './types.ts';

const guest: PublicProfile = {
	id: '0b9f6a52-6a3e-4c1a-9f55-0d0f2b7f9c11',
	name: 'Riley',
	avatarUrl: '',
	memberSince: '2026-03-01T00:00:00Z',
	verified: false,
	listingIds: [],
	guestReviews: { count: 0, average: 0, reviews: [] }
};
const stays = [{ id: 'cabin' }, { id: 'loft' }] as Stay[];

void test('a name slug is not treated as an account id', () => {
	assert.equal(isAccountId('riley-park'), false);
	assert.equal(isAccountId(guest.id), true);
});

void test('a guest with no listings gets none of other people’s stays', () => {
	const view = accountView(guest, stays);
	assert.deepEqual(view.stays, []);
	assert.equal(view.meta, 'Member since March 2026');
	assert.equal(view.verifiedLabel, undefined);
});

void test('a member who hosts shows only their own listings', () => {
	const view = accountView({ ...guest, verified: true, listingIds: ['loft'] }, stays);
	assert.deepEqual(
		view.stays.map((stay) => stay.id),
		['loft']
	);
	assert.equal(view.verifiedLabel, 'ID verified');
});
