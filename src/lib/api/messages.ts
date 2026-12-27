import { ApiError, api } from '#lib/api/api.ts';
import { preparePhoto, putPhoto } from '#lib/api/listingMedia.ts';
import type { BookingStatus } from '#lib/api/bookings.ts';
import { withoutPrivateDetails } from '#lib/messages/privateDetails.ts';
import {
	isRecord,
	readArray,
	readBoolean,
	readField,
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
	readonly counterpartyId?: string;
	readonly counterpartyName: string;
	readonly counterpartyAvatarUrl?: string;
	readonly lastMessageAt?: string;
	readonly lastMessagePreview: string;
	readonly unreadCount: number;
	readonly counterpartyReplyMinutes?: number;
	readonly canDelete: boolean;
	readonly pinned: boolean;
	readonly stayEnded: boolean;
	readonly stay?: ConversationStay;
	readonly damageReportable: boolean;
	readonly bookingEmailChanged: boolean;
}

export interface ConversationStay {
	readonly bookingId: string;
	readonly startsOn: string;
	readonly endsOn: string;
	readonly status: BookingStatus;
}

export const REACTION_EMOJI = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const;

export interface Reaction {
	readonly emoji: string;
	readonly role: MessageRole;
}

export interface ReplyPreview {
	readonly id: string;
	readonly senderRole: SenderRole;
	readonly body: string;
}

export interface ChatMessage {
	readonly id: string;
	readonly conversationId: string;
	readonly senderRole: SenderRole;
	readonly body: string;
	readonly createdAt: string;
	readonly bookingId?: string;
	readonly replyTo?: ReplyPreview;
	readonly reactions: readonly Reaction[];
	readonly automatic?: boolean;
	readonly private?: boolean;
	readonly details?: string;
	readonly imageUrl?: string;
	readonly sticker?: string;
}

const MAX_CHAT_PHOTO_BYTES = 7 * 1024 * 1024;

export interface OutgoingMessage {
	readonly id: string;
	readonly body: string;
	readonly replyToId?: string;
	readonly photo?: Blob;
	readonly imageKey?: string;
	readonly sticker?: string;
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
		counterpartyId: readOptionalString(raw, 'counterparty_id'),
		counterpartyName: readString(raw, 'counterparty_name'),
		counterpartyAvatarUrl: readOptionalString(raw, 'counterparty_avatar_url'),
		lastMessageAt: readOptionalString(raw, 'last_message_at'),
		lastMessagePreview: readString(raw, 'last_message_preview'),
		unreadCount: readNumber(raw, 'unread_count'),
		counterpartyReplyMinutes: readOptionalPositive(raw, 'counterparty_reply_minutes'),
		canDelete: readBoolean(raw, 'can_delete'),
		pinned: readBoolean(raw, 'pinned'),
		stayEnded: readBoolean(raw, 'stay_ended'),
		stay: parseStay(readField(raw, 'stay')),
		damageReportable: readBoolean(raw, 'damage_reportable'),
		bookingEmailChanged: readBoolean(raw, 'booking_email_changed')
	};
}

function parseStay(raw: unknown): ConversationStay | undefined {
	if (!isRecord(raw)) return undefined;
	return {
		bookingId: readString(raw, 'booking_id'),
		startsOn: readString(raw, 'starts_on'),
		endsOn: readString(raw, 'ends_on'),
		status: readString(raw, 'status') as BookingStatus
	};
}

function readOptionalPositive(raw: unknown, key: string): number | undefined {
	const value = readNumber(raw, key, 0);
	return value > 0 ? value : undefined;
}

function parseSender(value: string): SenderRole {
	if (value === 'system') return 'system';
	return value === 'host' ? 'host' : 'guest';
}

export function parseReactions(raw: unknown[]): Reaction[] {
	return raw.map((reaction) => ({
		emoji: readString(reaction, 'emoji'),
		role: readString(reaction, 'role') === 'host' ? 'host' : 'guest'
	}));
}

function parseReply(raw: unknown): ReplyPreview | undefined {
	if (!isRecord(raw)) return undefined;
	return {
		id: readString(raw, 'id'),
		senderRole: parseSender(readString(raw, 'sender_role')),
		body: readString(raw, 'body')
	};
}

export function parseMessage(raw: unknown): ChatMessage {
	return {
		id: readString(raw, 'id'),
		conversationId: readString(raw, 'conversation_id'),
		senderRole: parseSender(readString(raw, 'sender_role')),
		body: readString(raw, 'body'),
		createdAt: readString(raw, 'created_at'),
		bookingId: readOptionalString(raw, 'booking_id'),
		replyTo: parseReply(readField(raw, 'reply_to')),
		reactions: parseReactions(readArray(raw, 'reactions')),
		automatic: readBoolean(raw, 'automatic'),
		private: readBoolean(raw, 'private'),
		details: readOptionalString(raw, 'details'),
		imageUrl: readOptionalString(raw, 'image_url'),
		sticker: readOptionalString(raw, 'sticker')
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
	const raw = await api(`/api/v1/conversations/${encodeURIComponent(id)}/messages${query}`, {
		...options,
		savedCopy: withoutPrivateDetails
	});
	return {
		messages: readArray(raw, 'messages').map(parseMessage),
		hasMore: readBoolean(raw, 'has_more')
	};
}

function messagePath(conversationId: string, messageId?: string): string {
	const base = `/api/v1/conversations/${encodeURIComponent(conversationId)}/messages`;
	return messageId ? `${base}/${encodeURIComponent(messageId)}` : base;
}

export async function sendMessage(
	conversationId: string,
	outgoing: OutgoingMessage
): Promise<ChatMessage> {
	const raw = await api(messagePath(conversationId), {
		method: 'POST',
		body: {
			id: outgoing.id,
			body: outgoing.body,
			reply_to_id: outgoing.replyToId,
			image_key: outgoing.imageKey,
			sticker: outgoing.sticker
		}
	});
	return parseMessage(raw);
}

export async function prepareChatPhoto(file: File): Promise<Blob> {
	const photo = await preparePhoto(file);
	if (photo.size > MAX_CHAT_PHOTO_BYTES) {
		throw new ApiError(0, 'That photo is too big. Pick another.');
	}
	return photo;
}

export async function uploadChatPhoto(conversationId: string, photo: Blob): Promise<string> {
	const path = `/api/v1/conversations/${encodeURIComponent(conversationId)}/images`;
	return readString(await putPhoto(path, photo), 'image_key');
}

export async function deleteMessage(conversationId: string, messageId: string): Promise<void> {
	await api(messagePath(conversationId, messageId), { method: 'DELETE' });
}

export async function deleteConversation(id: string): Promise<void> {
	await api(`/api/v1/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function pinConversation(id: string, pinned: boolean): Promise<void> {
	await api(`/api/v1/conversations/${encodeURIComponent(id)}/pin`, {
		method: 'PUT',
		body: { pinned }
	});
}

export async function toggleReaction(
	conversationId: string,
	messageId: string,
	emoji: string
): Promise<Reaction[]> {
	const raw = await api(`${messagePath(conversationId, messageId)}/reactions`, {
		method: 'POST',
		body: { emoji }
	});
	return parseReactions(readArray(raw, 'reactions'));
}

export async function markRead(id: string): Promise<void> {
	await api(`/api/v1/conversations/${encodeURIComponent(id)}/read`, { method: 'POST' });
}
