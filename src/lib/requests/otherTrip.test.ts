import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findOverlapping, isConfirmedTrip, findSameStay } from './otherTrip.ts';

const trip = {
	status: 'requested' as const,
	startsOn: '2026-12-18',
	endsOn: '2026-12-21',
	role: 'guest' as const
};

const find = (start: string, end: string) => findOverlapping([trip], start, end);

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

void test('only a confirmed trip needs the cancellation steps', () => {
	assert.equal(isConfirmedTrip('confirmed'), true);
	assert.equal(isConfirmedTrip('requested'), false);
});

void test('a trip still being paid for holds its dates', () => {
	const paying = { ...trip, status: 'awaiting_payment' as const };
	assert.equal(findOverlapping([paying], paying.startsOn, paying.endsOn), paying);
});
