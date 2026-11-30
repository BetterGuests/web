import { isRecord, readArray, readBoolean, readString } from '#lib/api/json.ts';
import { DOCUMENT_ONLY_VERSION } from '#lib/identity/disclosure.ts';
import type { FaceMatch, FaceMatchStatus, Requirements } from '#lib/identity/types.ts';

export const DOCUMENT_ONLY: Requirements = {
	policyVersion: DOCUMENT_ONLY_VERSION,
	selfieRequired: false,
	faceAvailable: false,
	facePolicyVersion: '',
	faceExcludedRegions: []
};

// US states, DC and territories for the two "where" questions. The server
// keeps its own list and decides; this only fills the menus.
export const US_REGIONS: readonly (readonly [string, string])[] = [
	['AL', 'Alabama'],
	['AK', 'Alaska'],
	['AZ', 'Arizona'],
	['AR', 'Arkansas'],
	['CA', 'California'],
	['CO', 'Colorado'],
	['CT', 'Connecticut'],
	['DE', 'Delaware'],
	['DC', 'District of Columbia'],
	['FL', 'Florida'],
	['GA', 'Georgia'],
	['HI', 'Hawaii'],
	['ID', 'Idaho'],
	['IL', 'Illinois'],
	['IN', 'Indiana'],
	['IA', 'Iowa'],
	['KS', 'Kansas'],
	['KY', 'Kentucky'],
	['LA', 'Louisiana'],
	['ME', 'Maine'],
	['MD', 'Maryland'],
	['MA', 'Massachusetts'],
	['MI', 'Michigan'],
	['MN', 'Minnesota'],
	['MS', 'Mississippi'],
	['MO', 'Missouri'],
	['MT', 'Montana'],
	['NE', 'Nebraska'],
	['NV', 'Nevada'],
	['NH', 'New Hampshire'],
	['NJ', 'New Jersey'],
	['NM', 'New Mexico'],
	['NY', 'New York'],
	['NC', 'North Carolina'],
	['ND', 'North Dakota'],
	['OH', 'Ohio'],
	['OK', 'Oklahoma'],
	['OR', 'Oregon'],
	['PA', 'Pennsylvania'],
	['RI', 'Rhode Island'],
	['SC', 'South Carolina'],
	['SD', 'South Dakota'],
	['TN', 'Tennessee'],
	['TX', 'Texas'],
	['UT', 'Utah'],
	['VT', 'Vermont'],
	['VA', 'Virginia'],
	['WA', 'Washington'],
	['WV', 'West Virginia'],
	['WI', 'Wisconsin'],
	['WY', 'Wyoming'],
	['PR', 'Puerto Rico'],
	['GU', 'Guam'],
	['VI', 'U.S. Virgin Islands'],
	['AS', 'American Samoa'],
	['MP', 'Northern Mariana Islands'],
	['XX', 'Outside the United States']
];

// faceOffered: both answers given, both in the US, neither excluded.
export function faceOffered(
	requirements: Requirements,
	residence: string,
	current: string
): boolean {
	const allowed = (region: string) =>
		region !== '' && region !== 'XX' && !requirements.faceExcludedRegions.includes(region);
	return requirements.faceAvailable && allowed(residence) && allowed(current);
}

const STATUS_COPY: Record<FaceMatchStatus, string> = {
	compared: 'The selfie was compared with the ID photo.',
	no_face_on_document: 'No score: no face was found on the ID photo.',
	no_face_in_selfie: 'No score: no face was found in the selfie.',
	unavailable: 'No score: the comparison didn’t run.',
	not_offered_region:
		'No score: the ID is from a state where we don’t compare faces, so the selfie was deleted unread.'
};

export function requirementsFrom(raw: unknown): Requirements {
	return {
		policyVersion: readString(raw, 'policy_version'),
		selfieRequired: readBoolean(raw, 'selfie_required'),
		faceAvailable: readBoolean(raw, 'face_available'),
		facePolicyVersion: readString(raw, 'face_policy_version'),
		faceExcludedRegions: readArray(raw, 'face_excluded_regions').filter(
			(value): value is string => typeof value === 'string'
		)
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
