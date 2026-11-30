import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkoutRequest } from './request.ts';
import { checkoutQuery, datesProblem, isoDay, keepsDates } from './tripChange.ts';

const trip = { listing: 'a b', start: '2026-12-16', end: '2026-12-18', guests: 2 };
const day = (date: number) => new Date(2026, 11, date);

void test('a day keeps its local date', () => {
	assert.equal(isoDay(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

void test('the checkout address reads back as the same trip', () => {
	const read = checkoutRequest(new URLSearchParams(checkoutQuery(trip)));
	assert.deepEqual(read, { ...trip, datesWork: true });
});

void test('both days are needed', () => {
	assert.equal(datesProblem(null, null, 1), 'Pick your check-in day.');
	assert.equal(datesProblem(day(16), null, 1), 'Pick your checkout day.');
});

void test('a stay shorter than the minimum is refused', () => {
	assert.equal(datesProblem(day(16), day(18), 3), 'This stay needs at least 3 nights.');
	assert.equal(datesProblem(day(16), day(19), 3), '');
});

void test('only a guest change keeps the held dates', () => {
	const params = (change: Partial<typeof trip>) =>
		new URLSearchParams(checkoutQuery({ ...trip, ...change }));
	assert.equal(keepsDates(params({ guests: 4 }), trip), true);
	assert.equal(keepsDates(params({ end: '2026-12-19' }), trip), false);
	assert.equal(keepsDates(params({ listing: 'other' }), trip), false);
	assert.equal(keepsDates(new URLSearchParams(), trip), false);
});
