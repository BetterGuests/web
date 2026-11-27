import { api } from '#lib/api/api.ts';
import { readArray, readBoolean, readString } from '#lib/api/json.ts';
import { parseTrigger, type AutoMessageDraft } from '#lib/stays/autoMessages.ts';

export interface AutoMessage extends AutoMessageDraft {
	readonly id: string;
}

export interface AutoMessageOverview {
	readonly listingTitle: string;
	readonly messages: AutoMessage[];
	readonly suggestions: AutoMessageDraft[];
}

function parseDraft(raw: unknown): AutoMessageDraft {
	return {
		name: readString(raw, 'name'),
		trigger: parseTrigger(readString(raw, 'trigger')),
		body: readString(raw, 'body'),
		private: readBoolean(raw, 'private'),
		enabled: readBoolean(raw, 'enabled')
	};
}

function parseAutoMessage(raw: unknown): AutoMessage {
	return { id: readString(raw, 'id'), ...parseDraft(raw) };
}

function path(listingId: string, messageId?: string): string {
	const base = `/api/v1/listings/${encodeURIComponent(listingId)}/auto-messages`;
	return messageId ? `${base}/${encodeURIComponent(messageId)}` : base;
}

function body(draft: AutoMessageDraft) {
	return {
		name: draft.name,
		trigger: draft.trigger,
		body: draft.body,
		private: draft.private,
		enabled: draft.enabled
	};
}

export async function getAutoMessages(listingId: string): Promise<AutoMessageOverview> {
	const raw = await api(path(listingId));
	return {
		listingTitle: readString(raw, 'listing_title'),
		messages: readArray(raw, 'messages').map(parseAutoMessage),
		suggestions: readArray(raw, 'suggestions').map(parseDraft)
	};
}

export async function saveAutoMessage(
	listingId: string,
	draft: AutoMessageDraft,
	messageId?: string
): Promise<AutoMessage> {
	const raw = await api(path(listingId, messageId), {
		method: messageId ? 'PUT' : 'POST',
		body: body(draft)
	});
	return parseAutoMessage(raw);
}

export async function deleteAutoMessage(listingId: string, messageId: string): Promise<void> {
	await api(path(listingId, messageId), { method: 'DELETE' });
}
