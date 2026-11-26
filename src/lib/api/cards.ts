import { api, apiParsed } from '#lib/api/api.ts';
import { parseWallet, type Wallet } from '#lib/billing/cards.ts';
import { parseCollectSession, type CollectSession } from '#lib/billing/vgsCollect.ts';

const CARDS_PATH = '/api/v1/payments/cards';

function cardPath(id: string): string {
	return `${CARDS_PATH}/${encodeURIComponent(id)}`;
}

export function fetchWallet(signal?: AbortSignal): Promise<Wallet> {
	return apiParsed(CARDS_PATH, { signal }, parseWallet);
}

export async function removeSavedCard(id: string): Promise<void> {
	await api(cardPath(id), { method: 'DELETE' });
}

export function startCardArt(id: string): Promise<CollectSession> {
	return apiParsed(`${cardPath(id)}/art/session`, { method: 'POST' }, parseCollectSession);
}

export async function linkCardArt(id: string, vaultCardId: string): Promise<void> {
	await api(`${cardPath(id)}/art`, { method: 'PUT', body: { vgs_card_id: vaultCardId } });
}

export async function styleCard(id: string, bankName: string, color: string): Promise<void> {
	await api(`${cardPath(id)}/style`, { method: 'PUT', body: { bank_name: bankName, color } });
}
