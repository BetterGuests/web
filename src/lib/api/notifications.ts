import { api } from '#lib/api/api.ts';
import { readArray, readNumber, readOptionalString, readString } from '#lib/api/json.ts';
import type { TripNotification } from '#lib/trips/types.ts';

export interface NotificationInbox {
	readonly notifications: TripNotification[];
	readonly unreadCount: number;
}

export async function listNotifications(): Promise<NotificationInbox> {
	const raw = await api('/api/v1/notifications');
	return {
		unreadCount: readNumber(raw, 'unread_count'),
		notifications: readArray(raw, 'notifications').map((item) => ({
			id: readString(item, 'id'),
			bookingId: readString(item, 'booking_id'),
			role: readString(item, 'role') === 'host' ? 'host' : 'guest',
			kind: readString(item, 'kind'),
			title: readString(item, 'title'),
			body: readString(item, 'body'),
			createdAt: readString(item, 'created_at'),
			read: Boolean(readOptionalString(item, 'read_at'))
		}))
	};
}

export async function markNotificationRead(id: string): Promise<void> {
	await api(`/api/v1/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' });
}

export async function markAllNotificationsRead(): Promise<void> {
	await api('/api/v1/notifications/read', { method: 'POST' });
}
