import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isUnavailable, nextSelection } from './availability.ts';
import {
	NO_RULES,
	brokenRule,
	calendarNote,
	closedRanges,
	dayMinimum,
	minimumStay,
	nightsEstimate,
	parseStayRules
} from './stayRules.ts';

const jan = (day: number) => new Date(2027, 0, day);
const iso = (day: number) => `2027-01-${String(day).padStart(2, '0')}`;
const stay = (from: number, to: number) => ({ startsOn: iso(from), endsOn: iso(to) });

const changes: Readonly<Record<number, object>> = {
	5: { night: 'booked' },
	6: { night: 'booked' },
	10: { minimum_nights: 3 },
	11: { arrivals: false },
	14: { departures: false },
	20: { night: 'closed' },
	25: { night: 'short_notice' }
};

const rules = parseStayRules({
	connected: true,
	currency: 'USD',
	days: Array.from({ length: 31 }, (_, index) => ({
		date: iso(index + 1),
		night: 'open',
		minimum_nights: 2,
		arrivals: true,
		departures: true,
		price_cents: 20000 + index,
		...changes[index + 1]
	}))
});
const closed = closedRanges(rules);
const none = { start: null, end: null };

void test('closed nights become ranges the calendar can cross out', () => {
	assert.deepEqual(closed, [
		{ start: jan(5), end: jan(7) },
		{ start: jan(20), end: jan(21) },
		{ start: jan(25), end: jan(26) }
	]);
});

void test('a guest cannot pick fewer nights than the check-in day needs', () => {
	const picked = nextSelection(jan(10), none, closed, rules);
	assert.deepEqual(picked, { start: jan(10), end: null });
	for (const day of [11, 12]) {
		assert.equal(isUnavailable(jan(day), picked, closed, rules), true);
		assert.deepEqual(nextSelection(jan(day), picked, closed, rules), picked);
	}
	assert.deepEqual(nextSelection(jan(13), picked, closed, rules), {
		start: jan(10),
		end: jan(13)
	});
});

void test('days that cannot start or end a stay are not offered', () => {
	assert.equal(isUnavailable(jan(11), none, closed, rules), true);
	assert.equal(isUnavailable(jan(4), none, closed, rules), true);
	assert.equal(isUnavailable(jan(3), none, closed, rules), false);
	assert.equal(isUnavailable(jan(14), { start: jan(12), end: null }, closed, rules), true);
	assert.equal(isUnavailable(jan(5), { start: jan(3), end: null }, closed, rules), false);
	assert.deepEqual(nextSelection(jan(12), { start: jan(15), end: null }, closed, rules), {
		start: jan(12),
		end: null
	});
});

void test('places without host rules keep every open day', () => {
	assert.equal(isUnavailable(jan(11), { start: jan(10), end: null }, []), false);
	assert.equal(brokenRule(NO_RULES, stay(10, 11)), null);
	assert.equal(minimumStay(NO_RULES, 1, jan(10)), 'Minimum stay: 1 night');
	assert.equal(calendarNote(NO_RULES, null), '');
});

void test('each broken rule has its own reason', () => {
	const reason = (from: number, to: number) => {
		const broken = brokenRule(rules, stay(from, to));
		return broken && [broken.status, broken.code, broken.message];
	};
	assert.deepEqual(reason(10, 12), [
		422,
		'stay_too_short',
		'a stay from that day needs at least 3 nights'
	]);
	assert.deepEqual(reason(4, 6), [409, '', 'those dates are no longer available']);
	assert.equal(reason(11, 13)?.[1], 'no_check_in');
	assert.equal(reason(12, 14)?.[1], 'no_check_out');
	assert.equal(reason(19, 21)?.[1], 'dates_closed');
	assert.equal(reason(24, 26)?.[1], 'short_notice');
	assert.equal(reason(10, 13), null);
	assert.equal(reason(18, 20), null);
});

void test('the minimum stay is told for the chosen day and across the calendar', () => {
	assert.equal(minimumStay(rules, 1, jan(10)), 'Minimum stay from Jan 10: 3 nights');
	assert.equal(calendarNote(rules, null), 'Minimum stay: 2 to 3 nights, by check-in day');
	assert.equal(dayMinimum(jan(10), rules), '3-night minimum');
	assert.equal(dayMinimum(jan(11), rules), 'no check-in');
	assert.equal(dayMinimum(jan(5), rules), '');
});

void test('the nights are added up only when every one has a price', () => {
	const estimate = nightsEstimate(rules, stay(10, 13));
	assert.ok(estimate);
	assert.equal(estimate.totalCents, 20009 + 20010 + 20011);
	assert.equal(estimate.nights?.length, 3);
	assert.equal(estimate.estimate, true);
	assert.equal(nightsEstimate(rules, { startsOn: iso(31), endsOn: '2027-02-02' }), null);
	assert.equal(nightsEstimate(NO_RULES, stay(10, 13)), null);
});
