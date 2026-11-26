import { notificationPath } from '../trips/trips.ts';
import type { TripNotification } from '../trips/types.ts';

const BADGE_LIMIT = 99;

export interface SectionCounts {
	readonly trips: number;
	readonly dashboard: number;
	readonly reviews: number;
}

type Activity = Pick<TripNotification, 'kind' | 'bookingId' | 'role' | 'read'>;

export function badgeLabel(count: number): string {
	return count > BADGE_LIMIT ? `${BADGE_LIMIT}+` : String(count);
}

export function sectionOf(
	notification: Pick<Activity, 'kind' | 'bookingId' | 'role'>
): keyof SectionCounts {
	if (notificationPath(notification).startsWith('/reviews/')) return 'reviews';
	return notification.role === 'host' ? 'dashboard' : 'trips';
}

export function sectionCounts(notifications: readonly Activity[]): SectionCounts {
	const counts = { trips: 0, dashboard: 0, reviews: 0 };
	for (const notification of notifications) {
		if (!notification.read && notification.role !== 'team') counts[sectionOf(notification)] += 1;
	}
	return counts;
}

export function isFromCounterparty(senderRole: string, myRole: string): boolean {
	return senderRole !== 'system' && senderRole !== myRole;
}
