import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sameDay, shortTime } from './messageTime.ts';

const NOW = Date.parse('2026-06-10T12:00:00Z');

void test('shortTime shows now, minutes and hours', () => {
	assert.equal(shortTime('2026-06-10T11:59:40Z', NOW), 'now');
	assert.equal(shortTime('2026-06-10T11:30:00Z', NOW), '30m');
	assert.equal(shortTime('2026-06-10T07:00:00Z', NOW), '5h');
});

void test('shortTime shows a date after a day', () => {
	assert.match(shortTime('2026-06-01T12:00:00Z', NOW), /Jun/);
});

void test('shortTime is empty without a timestamp', () => {
	assert.equal(shortTime(undefined, NOW), '');
});

void test('sameDay compares calendar days', () => {
	assert.equal(sameDay('2026-06-10T12:00:00', '2026-06-10T18:30:00'), true);
	assert.equal(sameDay('2026-06-10T12:00:00', '2026-06-11T12:00:00'), false);
});
