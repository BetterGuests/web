import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handoffQuery, readHandoff } from './handoff.ts';

const stay = { startsOn: '2027-01-10', endsOn: '2027-01-13' };
const guests = { adults: 2, children: 1, infants: 0, pets: 1 };

void test('the page before checkout reads back the same stay and guests', () => {
	const read = readHandoff(new URLSearchParams(handoffQuery(stay, guests)));
	assert.deepEqual(read, { stay, guests });
});

void test('a broken address never makes up dates and always has one adult', () => {
	assert.equal(readHandoff(new URLSearchParams('start=2027-01-13&end=2027-01-10')), null);
	assert.equal(readHandoff(new URLSearchParams('')), null);
	const read = readHandoff(
		new URLSearchParams('start=2027-01-10&end=2027-01-13&adults=-4&children=x&pets=900')
	);
	assert.deepEqual(read?.guests, { adults: 1, children: 0, infants: 0, pets: 50 });
});
