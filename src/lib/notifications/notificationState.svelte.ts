import { listConversations, type Conversation } from '#lib/api/messages.ts';
import { listNotifications, type NotificationInbox } from '#lib/api/notifications.ts';
import type { TripNotification } from '#lib/trips/types.ts';

interface NotificationState {
	unread: number;
	items: readonly TripNotification[];
	messages: number;
	hostMessages: number;
}

export const notificationState: NotificationState = $state({
	unread: 0,
	items: [],
	messages: 0,
	hostMessages: 0
});

let latestMessageRequest = 0;

function unreadIn(conversations: readonly Conversation[]): number {
	return conversations.reduce((total, conversation) => total + conversation.unreadCount, 0);
}

export function applyInbox(inbox: NotificationInbox): void {
	notificationState.unread = inbox.unreadCount;
	notificationState.items = inbox.notifications;
}

export function clearActivity(): void {
	latestMessageRequest += 1;
	applyInbox({ unreadCount: 0, notifications: [] });
	notificationState.messages = 0;
	notificationState.hostMessages = 0;
}

export async function refreshUnread(): Promise<void> {
	try {
		applyInbox(await listNotifications());
	} catch {
		return;
	}
}

export async function refreshMessages(): Promise<Conversation[]> {
	const request = ++latestMessageRequest;
	try {
		const conversations = await listConversations();
		if (request !== latestMessageRequest) return conversations;
		notificationState.messages = unreadIn(conversations);
		notificationState.hostMessages = unreadIn(
			conversations.filter((conversation) => conversation.role === 'host')
		);
		return conversations;
	} catch {
		return [];
	}
}
