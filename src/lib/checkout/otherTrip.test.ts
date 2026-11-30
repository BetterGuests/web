import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CancellationOptions } from '#lib/trips/types.ts';
import { cancelChoice, findOverlapping, findSameStay } from './otherTrip.ts';

const trip = {
	status: 'requested' as const,
	startsOn: '2026-12-18',
	endsOn: '2026-12-21',
	role: 'guest' as const
};

const find = (start: string, end: string) => findOverlapping([trip], start, end);

const paid = (refundCents: number, canCancel = true): CancellationOptions => ({
	role: 'guest',
	canCancel,
	amountCents: 60000,
	refundCents,
	currency: 'usd',
	canReport: false
});

const money = (cents: number) => `$${cents / 100}`;

void test('any home on shared dates counts', () => {
	assert.equal(find('2026-12-18', '2026-12-21'), trip);
	assert.equal(find('2026-12-20', '2026-12-23'), trip);
});

void test('back to back trips do not overlap', () => {
	assert.equal(find('2026-12-21', '2026-12-24'), undefined);
	assert.equal(find('2026-12-15', '2026-12-18'), undefined);
});

void test('a dead trip or a stay you are hosting is ignored', () => {
	const others = [
		{ ...trip, status: 'cancelled' as const },
		{ ...trip, status: 'declined' as const },
		{ ...trip, role: 'host' as const }
	];
	assert.equal(findOverlapping(others, '2026-12-18', '2026-12-21'), undefined);
});

void test('only the same home on the same dates is the trip already asked for', () => {
	const asked = { ...trip, listingId: 'cabin' };
	const same = (listingId: string, start: string, end: string) =>
		findSameStay([asked], listingId, start, end);
	assert.equal(same('cabin', '2026-12-18', '2026-12-21'), asked);
	assert.equal(same('loft', '2026-12-18', '2026-12-21'), undefined);
	assert.equal(same('cabin', '2026-12-18', '2026-12-22'), undefined);
});

void test('a cancelled request does not count as already asked for', () => {
	const gone = { ...trip, listingId: 'cabin', status: 'cancelled' as const };
	assert.equal(findSameStay([gone], 'cabin', '2026-12-18', '2026-12-21'), undefined);
});

void test('an unpaid trip says nothing was charged', () => {
	assert.match(cancelChoice(null, money).outcome, /not been charged/);
});

void test('a paid trip states the exact money coming back', () => {
	assert.equal(cancelChoice(paid(60000), money).outcome, 'You get all $600 back.');
	assert.equal(cancelChoice(paid(30000), money).outcome, 'You get $300 of $600 back.');
	assert.match(cancelChoice(paid(0), money).outcome, /not get any money back/);
});

void test('a trip that cannot be cancelled offers no cancel button', () => {
	assert.equal(cancelChoice(paid(0, false), money).canCancel, false);
});
