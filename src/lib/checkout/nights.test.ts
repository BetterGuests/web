import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guestsLabel, nightsBetween } from './nights.ts';

void test('nightsBetween counts nights across a month end', () => {
	assert.equal(nightsBetween('2026-12-04', '2026-12-06'), 2);
	assert.equal(nightsBetween('2026-11-29', '2026-12-02'), 3);
});

void test('nightsBetween survives a daylight saving change', () => {
	assert.equal(nightsBetween('2026-03-07', '2026-03-10'), 3);
});

void test('guestsLabel pluralises', () => {
	assert.equal(guestsLabel(1), '1 guest');
	assert.equal(guestsLabel(3), '3 guests');
});
