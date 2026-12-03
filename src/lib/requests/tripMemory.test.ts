import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keepTrip, keptTrip } from './tripMemory.ts';

const trip = (listing: string, guests: number) => ({
	listing,
	start: '2026-12-16',
	end: '2026-12-18',
	guests
});
const family = { adults: 2, children: 1, infants: 1, pets: 1 };

void test('a listing with nothing kept gives nothing back', () => {
	assert.equal(keptTrip('never'), undefined);
});

void test('the guest breakdown survives while the headcount matches', () => {
	keepTrip(trip('same', 3), family);
	keepTrip(trip('same', 3));
	assert.deepEqual(keptTrip('same')?.party, family);
});

void test('a new headcount becomes adults and keeps infants and pets', () => {
	keepTrip(trip('changed', 3), family);
	keepTrip(trip('changed', 4));
	assert.deepEqual(keptTrip('changed')?.party, { ...family, adults: 4, children: 0 });
});
