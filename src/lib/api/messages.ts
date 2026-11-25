import { api } from '#lib/api/api.ts';
import {
	readArray,
	readBoolean,
	readNumber,
	readOptionalString,
	readString
} from '#lib/api/json.ts';
import type { FetchOptions } from '#lib/api/types.ts';

export type MessageRole = 'guest' | 'host';

export type SenderRole = MessageRole | 'system';

export interface Conversation {
	readonly id: string;
	readonly listingId: string;
	readonly listingTitle: string;
	readonly role: MessageRole;
	readonly counterpartyName: string;
	readonly counterpartyAvatarUrl?: string;
	readonly lastMessageAt?: string;
	readonly lastMessagePreview: string;
	readonly unreadCount: number;
}

export interface ChatMessage {
	readonly id: string;
	readonly conversationId: string;
	readonly senderRole: SenderRole;
	readonly body: string;
	readonly createdAt: string;
	readonly bookingId?: string;
}

export interface MessagePage {
	readonly messages: ChatMessage[];
	readonly hasMore: boolean;
}

export function parseConversation(raw: unknown): Conversation {
	return {
		id: readString(raw, 'id'),
		listingId: readString(raw, 'listing_id'),
		listingTitle: readString(raw, 'listing_title'),
		role: readString(raw, 'role') === 'host' ? 'host' : 'guest',
		counterpartyName: readString(raw, 'counterparty_name'),
		counterpartyAvatarUrl: readOptionalString(raw, 'counterparty_avatar_url'),
		lastMessageAt: readOptionalString(raw, 'last_message_at'),
		lastMessagePreview: readString(raw, 'last_message_preview'),
		unreadCount: readNumber(raw, 'unread_count')
	};
}

function parseSender(value: string): SenderRole {
	if (value === 'system') return 'system';
	return value === 'host' ? 'host' : 'guest';
}

export function parseMessage(raw: unknown): ChatMessage {
	return {
		id: readString(raw, 'id'),
		conversationId: readString(raw, 'conversation_id'),
		senderRole: parseSender(readString(raw, 'sender_role')),
		body: readString(raw, 'body'),
		createdAt: readString(raw, 'created_at'),
		bookingId: readOptionalString(raw, 'booking_id')
	};
}

export async function listConversations(options: FetchOptions = {}): Promise<Conversation[]> {
	return readArray(await api('/api/v1/conversations', options), 'conversations').map(
		parseConversation
	);
}

export async function getConversation(
	id: string,
	options: FetchOptions = {}
): Promise<Conversation> {
	return parseConversation(await api(`/api/v1/conversations/${encodeURIComponent(id)}`, options));
}

export async function openConversation(target: {
	bookingId?: string;
	listingId?: string;
}): Promise<Conversation> {
	const raw = await api('/api/v1/conversations', {
		method: 'POST',
		body: { booking_id: target.bookingId, listing_id: target.listingId }
	});
	return parseConversation(raw);
}

export async function listMessages(
	id: string,
	before?: string,
	options: FetchOptions = {}
): Promise<MessagePage> {
	const query = before ? `?before=${encodeURIComponent(before)}` : '';
	const raw = await api(
		`/api/v1/conversations/${encodeURIComponent(id)}/messages${query}`,
		options
	);
	return {
		messages: readArray(raw, 'messages').map(parseMessage),
		hasMore: readBoolean(raw, 'has_more')
	};
}

export async function sendMessage(id: string, body: string): Promise<ChatMessage> {
	const raw = await api(`/api/v1/conversations/${encodeURIComponent(id)}/messages`, {
		method: 'POST',
		body: { body }
	});
	return parseMessage(raw);
}

export async function markRead(id: string): Promise<void> {
	await api(`/api/v1/conversations/${encodeURIComponent(id)}/read`, { method: 'POST' });
}
