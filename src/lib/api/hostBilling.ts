import { api } from '#lib/api/api.ts';
import {
	isRecord,
	readArray,
	readBoolean,
	readField,
	readNumber,
	readString
} from '#lib/api/json.ts';
import type { HostCard, SavedCard } from '#lib/billing/card.ts';

export interface HostBilling {
	hasCard: boolean;
	card: SavedCard | null;
	onHold: boolean;
	cards: HostCard[];
	listingCards: Record<string, string>;
}

function parseCard(value: unknown): SavedCard | null {
	if (!isRecord(value)) return null;
	return {
		brand: readString(value, 'brand'),
		last4: readString(value, 'last4'),
		expMonth: readNumber(value, 'exp_month'),
		expYear: readNumber(value, 'exp_year')
	};
}

function parseCards(json: unknown): HostCard[] {
	return readArray(json, 'cards').flatMap((entry) => {
		const card = parseCard(entry);
		const id = readString(entry, 'id');
		return card && id ? [{ ...card, id, isDefault: readBoolean(entry, 'is_default') }] : [];
	});
}

function parseListingCards(json: unknown): Record<string, string> {
	const chosen = readField(json, 'listing_cards');
	if (!isRecord(chosen)) return {};
	return Object.fromEntries(
		Object.entries(chosen).filter(
			(entry): entry is [string, string] => typeof entry[1] === 'string'
		)
	);
}

function parseBilling(json: unknown): HostBilling {
	return {
		hasCard: readBoolean(json, 'has_card'),
		card: parseCard(readField(json, 'card')),
		onHold: readBoolean(json, 'on_hold'),
		cards: parseCards(json),
		listingCards: parseListingCards(json)
	};
}

export async function getHostBilling(): Promise<HostBilling> {
	return parseBilling(await api('/api/v1/hosting/billing'));
}

export async function startCardSetup(): Promise<string> {
	return readString(
		await api('/api/v1/hosting/billing/setup', { method: 'POST' }),
		'client_secret'
	);
}

export async function finishCardSetup(
	setupIntentId: string,
	makeDefault: boolean
): Promise<HostBilling> {
	return parseBilling(
		await api('/api/v1/hosting/billing/card', {
			method: 'POST',
			body: { setup_intent_id: setupIntentId, make_default: makeDefault }
		})
	);
}

export async function makeDefaultCard(cardId: string): Promise<HostBilling> {
	return parseBilling(
		await api(`/api/v1/hosting/billing/cards/${cardId}/default`, { method: 'PUT' })
	);
}

export async function removeCard(cardId: string): Promise<HostBilling> {
	return parseBilling(await api(`/api/v1/hosting/billing/cards/${cardId}`, { method: 'DELETE' }));
}

export async function chooseListingCard(
	listingId: string,
	cardId: string | null
): Promise<HostBilling> {
	return parseBilling(
		await api(`/api/v1/hosting/billing/listings/${listingId}`, {
			method: 'PUT',
			body: { card_id: cardId }
		})
	);
}

export async function isPmsConnected(): Promise<boolean> {
	return readBoolean(await api('/api/v1/hosting/pms/providers'), 'connected');
}
