import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cancelWarning, hasStarted, type SuspendedBooking } from './bans.ts';

const booking: SuspendedBooking = {
	id: 'b1',
	listingTitle: 'Loft',
	bannedIsHost: true,
	startsOn: '2026-12-10',
	endsOn: '2026-12-12',
	status: 'confirmed',
	paidCents: 40000
};

void test('a confirmed stay cannot be cancelled from check-in day on', () => {
	assert.equal(hasStarted(booking, '2026-12-09'), false);
	assert.equal(hasStarted(booking, '2026-12-10'), true);
	assert.equal(hasStarted({ ...booking, status: 'requested' }, '2026-12-11'), false);
});

void test('the confirmation says what happens to the money', () => {
	assert.match(cancelWarning(booking, '$400'), /refunded \$400 now/);
	assert.match(cancelWarning({ ...booking, paidCents: 0 }, '$0'), /has not been charged/);
});
