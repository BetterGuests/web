import { api } from '#lib/api/api.ts';
import { readBoolean, readString } from '#lib/api/json.ts';
import type {
	Inquiry,
	StartInquiryOptions,
	VerificationState,
	VerificationStatus
} from '#lib/auth/types.ts';

const START_PATH = '/api/v1/verification/inquiries';
const STATUS_PATH = '/api/v1/verification/status';

function startUrl(replace: boolean, handoff: boolean): string {
	const params = new URLSearchParams();
	if (replace) params.set('replace', 'true');
	if (handoff) params.set('handoff', 'true');
	const query = params.toString();
	return query ? `${START_PATH}?${query}` : START_PATH;
}

export interface Handoff {
	readonly inquiryId: string;
	readonly oneTimeLink: string;
}

export async function startHandoff({
	replace = false
}: StartInquiryOptions = {}): Promise<Handoff> {
	const raw = await api(startUrl(replace, true), { method: 'POST' });
	return {
		inquiryId: readString(raw, 'inquiry_id'),
		oneTimeLink: readString(raw, 'one_time_link')
	};
}

export async function startInquiry({
	replace = false
}: StartInquiryOptions = {}): Promise<Inquiry> {
	const raw = await api(startUrl(replace, false), { method: 'POST' });
	return {
		inquiryId: readString(raw, 'inquiry_id'),
		sessionToken: readString(raw, 'session_token'),
		hostedUrl: readString(raw, 'hosted_url')
	};
}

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

export async function getVerificationStatus(inquiryId?: string): Promise<VerificationState> {
	const raw = await api(
		inquiryId ? `${STATUS_PATH}?${new URLSearchParams({ inquiry_id: inquiryId })}` : STATUS_PATH
	);
	const status = readString(raw, 'status', 'none');
	return {
		status: isVerificationStatus(status) ? status : 'none',
		verified: readBoolean(raw, 'verified')
	};
}
