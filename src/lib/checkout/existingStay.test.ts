import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canStartAgain, findOverlapping } from './existingStay.ts';

const booking = {
	listingId: 'cabin',
	status: 'requested' as const,
	startsOn: '2026-12-18',
	endsOn: '2026-12-21',
	role: 'guest' as const
};

const find = (start: string, end: string) => findOverlapping([booking], 'cabin', start, end);

void test('the same or partly shared dates count', () => {
	assert.equal(find('2026-12-18', '2026-12-21'), booking);
	assert.equal(find('2026-12-20', '2026-12-23'), booking);
	assert.equal(find('2026-12-16', '2026-12-19'), booking);
});

void test('back to back stays do not overlap', () => {
	assert.equal(find('2026-12-21', '2026-12-24'), undefined);
	assert.equal(find('2026-12-15', '2026-12-18'), undefined);
});

void test('another listing, a dead request or a host row is ignored', () => {
	const others = [
		{ ...booking, listingId: 'loft' },
		{ ...booking, status: 'cancelled' as const },
		{ ...booking, status: 'declined' as const },
		{ ...booking, role: 'host' as const }
	];
	assert.equal(findOverlapping(others, 'cabin', '2026-12-18', '2026-12-21'), undefined);
});

void test('only an unpaid or unapproved request can be restarted', () => {
	assert.equal(canStartAgain('requested'), true);
	assert.equal(canStartAgain('pending'), true);
	assert.equal(canStartAgain('confirmed'), false);
});
