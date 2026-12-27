import { api, failureOf } from '#lib/api/api.ts';
import { readArray, readString } from '#lib/api/json.ts';
import {
	parseCandidates,
	parseOutcomes,
	type PmsAnswerBody,
	type PmsCandidate,
	type PmsOutcome
} from '#lib/stays/pmsImport.ts';
import { parsePhotoCopies, type PhotoCopy } from '#lib/stays/photoCopies.ts';
import {
	parseSyncOutcomes,
	parseSyncPreview,
	type SyncOutcome,
	type SyncPair,
	type SyncPreview
} from '#lib/stays/pmsSync.ts';
import { parsePmsLinks, type PmsLink } from '#lib/stays/pmsLinks.ts';

export interface PmsConnection {
	provider: string;
	account: string;
	secret: string;
}

export async function previewPmsPlaces(connection: PmsConnection): Promise<PmsCandidate[]> {
	return parseCandidates(
		await api('/api/v1/hosting/pms/preview', { method: 'POST', body: connection })
	);
}

export async function importPmsPlaces(
	connection: PmsConnection,
	propertyIds: readonly string[],
	answers: Record<string, PmsAnswerBody>
): Promise<PmsOutcome[]> {
	return parseOutcomes(
		await api('/api/v1/hosting/pms/import', {
			method: 'POST',
			body: { ...connection, property_ids: propertyIds, answers }
		})
	);
}

export async function previewPmsSync(connection: PmsConnection): Promise<SyncPreview> {
	return parseSyncPreview(
		await api('/api/v1/hosting/pms/sync/preview', { method: 'POST', body: connection })
	);
}

export async function syncPmsPlaces(
	connection: PmsConnection,
	pairs: readonly SyncPair[]
): Promise<SyncOutcome[]> {
	const body = {
		...connection,
		pairs: pairs.map(({ propertyId, listingId }) => ({
			property_id: propertyId,
			listing_id: listingId
		}))
	};
	return parseSyncOutcomes(await api('/api/v1/hosting/pms/sync', { method: 'POST', body }));
}

export async function listPhotoCopies(): Promise<PhotoCopy[]> {
	return parsePhotoCopies(await api('/api/v1/hosting/pms/photos'));
}

export interface PmsProviderState {
	signIn: string[];
	saved: string[];
}

function names(raw: unknown, key: string): string[] {
	return readArray(raw, key).filter((entry) => typeof entry === 'string');
}

export async function listPmsProviders(): Promise<PmsProviderState> {
	const raw = await api('/api/v1/hosting/pms/providers');
	return { signIn: names(raw, 'sign_in'), saved: names(raw, 'token_saved') };
}

export async function forgetPmsToken(provider: string): Promise<void> {
	await api(`/api/v1/hosting/pms/tokens/${encodeURIComponent(provider)}`, { method: 'DELETE' });
}

export async function startPmsSignIn(provider: string): Promise<string> {
	const raw = await api('/api/v1/hosting/pms/authorize', { method: 'POST', body: { provider } });
	return readString(raw, 'url');
}

export async function finishPmsSignIn(
	provider: string,
	code: string,
	state: string
): Promise<string> {
	const body = { provider, code, state };
	return readString(await api('/api/v1/hosting/pms/connect', { method: 'POST', body }), 'pass');
}

const NOT_ON_THIS_SERVER = 404;

export async function listPmsLinks(): Promise<PmsLink[]> {
	try {
		return parsePmsLinks(await api('/api/v1/hosting/pms/connections'));
	} catch (error) {
		if (failureOf(error).status === NOT_ON_THIS_SERVER) return [];
		throw error;
	}
}

export async function disconnectPms(provider: string): Promise<void> {
	await api(`/api/v1/hosting/pms/connections/${encodeURIComponent(provider)}`, {
		method: 'DELETE'
	});
}
