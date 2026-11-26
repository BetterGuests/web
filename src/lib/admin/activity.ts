import type { MapMember } from '#lib/admin/userMap.ts';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const ONLINE_WINDOW_MS = 5 * MINUTE_MS;

export type ActivityLevel = 'online' | 'today' | 'week' | 'month' | 'quiet';

export const ACTIVITY_LEVELS: readonly { level: ActivityLevel; label: string }[] = [
	{ level: 'online', label: 'Online now' },
	{ level: 'today', label: 'Today' },
	{ level: 'week', label: 'This week' },
	{ level: 'month', label: 'This month' },
	{ level: 'quiet', label: 'Gone quiet' }
];

export function activityLevel(lastActiveAt: string | null, now: number): ActivityLevel {
	if (!lastActiveAt) return 'quiet';
	const idle = now - Date.parse(lastActiveAt);
	if (idle <= ONLINE_WINDOW_MS) return 'online';
	if (idle <= DAY_MS) return 'today';
	if (idle <= 7 * DAY_MS) return 'week';
	if (idle <= 30 * DAY_MS) return 'month';
	return 'quiet';
}

export function countByLevel(
	members: readonly MapMember[],
	now: number
): Record<ActivityLevel, number> {
	const counts: Record<ActivityLevel, number> = {
		online: 0,
		today: 0,
		week: 0,
		month: 0,
		quiet: 0
	};
	for (const member of members) counts[activityLevel(member.lastActiveAt, now)]++;
	return counts;
}

function lastActiveTime(member: MapMember): number {
	return member.lastActiveAt ? Date.parse(member.lastActiveAt) : Number.NEGATIVE_INFINITY;
}

export function byRecentActivity(members: readonly MapMember[]): MapMember[] {
	return [...members].sort((a, b) => lastActiveTime(b) - lastActiveTime(a));
}

export function byNewest(members: readonly MapMember[]): MapMember[] {
	return [...members].sort((a, b) => Date.parse(b.joinedAt) - Date.parse(a.joinedAt));
}
