import { api } from '#lib/api/api.ts';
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
