import assert from 'node:assert/strict';
import { test } from 'node:test';
import { finishPlan, notCheckedOutLine } from './finishTasks.ts';

const opensAt = '2026-12-13T15:00:00.000Z';
const early = new Date('2026-12-13T14:00:00Z');
const due = new Date('2026-12-13T16:00:00Z');
const guest = {
	role: 'guest' as const,
	phase: 'checked_in' as const,
	checkOutOpensAt: opensAt,
	timeZone: 'America/Los_Angeles'
};

void test('finishing checks the guest out only while checkout is open', () => {
	assert.equal(finishPlan(guest, due), 'check_out');
	assert.equal(finishPlan({ ...guest, phase: 'check_in_open' }, due), 'check_out');
	assert.equal(finishPlan(guest, early), 'later');
});

void test('a stay is only called checked out when it really ended', () => {
	assert.equal(finishPlan({ ...guest, phase: 'completed' }, early), 'checked_out');
	assert.equal(finishPlan({ ...guest, phase: 'checked_out' }, early), 'checked_out');
	assert.equal(finishPlan({ ...guest, phase: 'upcoming' }, due), 'later');
	assert.equal(finishPlan(null, due), 'later');
});

void test('an early guest is told when checkout opens', () => {
	assert.match(notCheckedOutLine(guest, early), /Checkout opens .*Dec 13/);
	assert.equal(notCheckedOutLine(null, early), 'You are not checked out yet.');
});
