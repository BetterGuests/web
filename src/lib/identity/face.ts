import { isRecord, readBoolean, readString } from '#lib/api/json.ts';
import { DOCUMENT_ONLY_VERSION } from '#lib/identity/disclosure.ts';
import type { FaceMatch, FaceMatchStatus, Requirements } from '#lib/identity/types.ts';

export const DOCUMENT_ONLY: Requirements = {
	policyVersion: DOCUMENT_ONLY_VERSION,
	selfiePolicyVersion: '',
	askState: false
};

const STATUS_COPY: Record<FaceMatchStatus, string> = {
	compared: 'The selfie was compared with the ID photo.',
	no_face_on_document: 'No score: no face was found on the ID photo.',
	no_face_in_selfie: 'No score: no face was found in the selfie.',
	unavailable: 'No score: the comparison didn’t run.'
};

export function requirementsFrom(raw: unknown): Requirements {
	return {
		policyVersion: readString(raw, 'policy_version'),
		selfiePolicyVersion: readString(raw, 'selfie_policy_version'),
		askState: readBoolean(raw, 'ask_state')
	};
}

function isStatus(value: string): value is FaceMatchStatus {
	return Object.hasOwn(STATUS_COPY, value);
}

function numberOrNull(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function parseFaceMatch(raw: unknown): FaceMatch | null {
	if (!isRecord(raw)) return null;
	const status = readString(raw, 'status');
	if (!isStatus(status)) return null;
	return {
		status,
		score: status === 'compared' ? numberOrNull(raw.score) : null,
		suggestedThreshold: numberOrNull(raw.suggested_threshold),
		severalFacesInSelfie: readBoolean(raw, 'several_faces_in_selfie')
	};
}

export function faceSummary(match: FaceMatch): string[] {
	const lines = [STATUS_COPY[match.status]];
	if (match.score !== null) {
		const reference =
			match.suggestedThreshold === null
				? ''
				: ` (published reference point ${match.suggestedThreshold.toFixed(3)})`;
		lines.push(`Similarity score ${match.score.toFixed(3)}${reference}. Higher is more alike.`);
	}
	if (match.severalFacesInSelfie) {
		lines.push('More than one face is in the selfie. Only the largest was compared.');
	}
	return lines;
}
