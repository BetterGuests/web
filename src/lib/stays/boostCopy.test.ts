import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boostPrice, boostStatus, daysLeft, placementLabel } from '#lib/stays/boostCopy.ts';

const NOW = Date.UTC(2026, 11, 3);
const DAY = 86_400_000;

void test('a boost price reads as dollars per thirty days', () => {
	assert.equal(boostPrice(2495), '$24.95 every 30 days');
	assert.equal(boostPrice(9995), '$99.95 every 30 days');
});

void test('days left rounds up and never goes negative', () => {
	assert.equal(daysLeft(new Date(NOW + 2.2 * DAY).toISOString(), NOW), 3);
	assert.equal(daysLeft(new Date(NOW - DAY).toISOString(), NOW), 0);
});

void test('status says renews or ends with the right unit', () => {
	assert.equal(boostStatus(true, new Date(NOW + 5 * DAY).toISOString(), NOW), 'Renews in 5 days');
	assert.equal(boostStatus(false, new Date(NOW + DAY).toISOString(), NOW), 'Ends in 1 day');
});

void test('every placement has a label', () => {
	assert.equal(placementLabel('home'), 'Featured on the home page');
	assert.equal(placementLabel('search'), 'Top of search');
});
