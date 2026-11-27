import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkoutOpensAt, checkoutWindow, timeUntil } from './checkoutWindow.ts';

const opensAt = '2026-12-13T15:00:00.000Z';
const guest = { role: 'guest' as const, phase: 'checked_in' as const, checkOutOpensAt: opensAt };

void test('checkout opens three hours before checkout time', () => {
	assert.equal(checkoutOpensAt('2026-12-13T18:00:00Z'), opensAt);
	assert.equal(checkoutOpensAt('not a date'), '');
});

void test('checkout stays locked until the window opens', () => {
	assert.equal(checkoutWindow(guest, new Date('2026-12-13T14:59:59Z')), 'not_yet');
	assert.equal(checkoutWindow(guest, new Date(opensAt)), 'open');
});

void test('a guest who never tapped check in still gets the checkout window', () => {
	const stay = { ...guest, phase: 'check_in_open' as const };
	assert.equal(checkoutWindow(stay, new Date(opensAt)), 'open');
});

void test('hosts and stays that have not started have no checkout window', () => {
	assert.equal(checkoutWindow({ ...guest, role: 'host' }, new Date(opensAt)), 'none');
	assert.equal(checkoutWindow({ ...guest, phase: 'upcoming' }, new Date(opensAt)), 'none');
});

void test('a stay that has ended counts as checked out', () => {
	assert.equal(checkoutWindow({ ...guest, phase: 'checked_out' }), 'done');
	assert.equal(checkoutWindow({ ...guest, phase: 'completed' }), 'done');
});

void test('time until reads in hours and minutes', () => {
	const now = new Date('2026-12-13T12:00:00Z');
	assert.equal(timeUntil('2026-12-13T14:14:00Z', now), '2h 14m');
	assert.equal(timeUntil('2026-12-13T12:45:00Z', now), '45m');
	assert.equal(timeUntil('2026-12-13T15:00:00Z', now), '3h');
	assert.equal(timeUntil('2026-12-16T12:00:00Z', now), '3 days');
	assert.equal(timeUntil('2026-12-13T11:00:00Z', now), 'now');
});
