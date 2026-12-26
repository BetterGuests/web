import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityLevel, byRecentActivity, countByLevel } from './activity.ts';
import type { MapMember } from './userMap.ts';

const NOW = Date.parse('2026-11-25T12:00:00');
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

function member(id: string, joinedMinutesAgo: number, activeMinutesAgo: number | null): MapMember {
	return {
		id,
		accountId: id,
		name: id,
		imageUrl: '',
		city: '',
		country: '',
		joinedAt: minutesAgo(joinedMinutesAgo),
		lastActiveAt: activeMinutesAgo === null ? null : minutesAgo(activeMinutesAgo),
		signIns30d: 0,
		hasHistory: true
	};
}

void test('sorts each member into one activity level', () => {
	assert.equal(activityLevel(minutesAgo(2), NOW), 'online');
	assert.equal(activityLevel(minutesAgo(60), NOW), 'today');
	assert.equal(activityLevel(minutesAgo(3 * 24 * 60), NOW), 'week');
	assert.equal(activityLevel(minutesAgo(20 * 24 * 60), NOW), 'month');
	assert.equal(activityLevel(minutesAgo(40 * 24 * 60), NOW), 'quiet');
	assert.equal(activityLevel(null, NOW), 'quiet');
});

void test('counts members per level', () => {
	const counts = countByLevel([member('a', 10, 1), member('b', 10, 1), member('c', 10, null)], NOW);
	assert.deepEqual(counts, { online: 2, today: 0, week: 0, month: 0, quiet: 1 });
});

void test('puts the most recently active first and never-active last', () => {
	const sorted = byRecentActivity([
		member('never', 1, null),
		member('old', 1, 500),
		member('new', 1, 1)
	]);
	assert.deepEqual(
		sorted.map((found) => found.id),
		['new', 'old', 'never']
	);
});
