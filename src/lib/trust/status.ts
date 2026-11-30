// Pure helpers for progressive verification (no app imports, so they can be
// unit-tested directly).

export interface TrustStatus {
	readonly phoneVerified: boolean;
	readonly agreementAccepted: boolean;
	readonly currentAgreementVersion: string;
	readonly idVerified: boolean;
	readonly completedStays: number;
}

function record(value: unknown): Record<string, unknown> {
	return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

export function parseTrustStatus(value: unknown): TrustStatus {
	const raw = record(value);
	return {
		phoneVerified: raw.phone_verified === true,
		agreementAccepted: raw.agreement_accepted === true,
		currentAgreementVersion:
			typeof raw.current_agreement_version === 'string' ? raw.current_agreement_version : '',
		idVerified: raw.id_verified === true,
		completedStays: typeof raw.completed_stays === 'number' ? raw.completed_stays : 0
	};
}

export function basicsPath(returnTo: string): string {
	return `/verify/basics?next=${encodeURIComponent(returnTo)}`;
}
