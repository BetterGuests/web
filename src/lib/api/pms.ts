import { api } from '#lib/api/api.ts';
import { readArray, readString } from '#lib/api/json.ts';
import {
	parseCandidates,
	parseOutcomes,
	type PmsAnswerBody,
	type PmsCandidate,
	type PmsOutcome
} from '#lib/stays/pmsImport.ts';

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

export async function listPmsSignIns(): Promise<string[]> {
	const raw = await api('/api/v1/hosting/pms/providers');
	return readArray(raw, 'sign_in').filter((entry) => typeof entry === 'string');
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
