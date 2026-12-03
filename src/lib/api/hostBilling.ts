import { api } from '#lib/api/api.ts';
import { isRecord, readBoolean, readNumber, readString, readField } from '#lib/api/json.ts';
import type { SavedCard } from '#lib/billing/card.ts';

export interface HostBilling {
	hasCard: boolean;
	card: SavedCard | null;
	onHold: boolean;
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

function parseBilling(json: unknown): HostBilling {
	return {
		hasCard: readBoolean(json, 'has_card'),
		card: parseCard(readField(json, 'card')),
		onHold: readBoolean(json, 'on_hold')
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

export async function finishCardSetup(setupIntentId: string): Promise<HostBilling> {
	return parseBilling(
		await api('/api/v1/hosting/billing/card', {
			method: 'POST',
			body: { setup_intent_id: setupIntentId }
		})
	);
}

export async function isPmsConnected(): Promise<boolean> {
	return readBoolean(await api('/api/v1/hosting/pms/providers'), 'connected');
}
