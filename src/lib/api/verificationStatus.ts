import { api } from '#lib/api/api.ts';
import { readBoolean, readString } from '#lib/api/json.ts';
import type { VerificationState, VerificationStatus } from '#lib/auth/types.ts';

const STATUS_PATH = '/api/v1/verification/status';

const VERIFICATION_STATUSES: readonly VerificationStatus[] = [
	'none',
	'created',
	'pending',
	'needs_review',
	'completed',
	'failed',
	'declined',
	'expired',
	'stale'
];

function isVerificationStatus(value: string): value is VerificationStatus {
	return (VERIFICATION_STATUSES as readonly string[]).includes(value);
}

export async function getVerificationStatus(): Promise<VerificationState> {
	const raw = await api(STATUS_PATH);
	const status = readString(raw, 'status', 'none');
	return {
		status: isVerificationStatus(status) ? status : 'none',
		verified: readBoolean(raw, 'verified')
	};
}
