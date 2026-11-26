import { api } from '#lib/api/api.ts';
import { readArray, readString } from '#lib/api/json.ts';
import type { Decision } from '#lib/api/proofs.ts';

const REASON_LABELS: Record<string, string> = {
	name_changed: 'The name is different from the last ID',
	name_unconfirmed: 'We could not compare the name with the last ID',
	under_age: 'The ID shows someone under 18',
	duplicate_identity: 'This identity is on another account',
	previously_declined: 'An earlier check was declined'
};

export interface IdentityReview {
	readonly verificationId: string;
	readonly inquiryId: string;
	readonly reasons: string[];
	readonly completedAt: string;
	readonly newName: string;
	readonly previousName: string;
}

export function reasonLabel(reason: string): string {
	return REASON_LABELS[reason] ?? 'Needs a closer look';
}

export async function listIdentityReviews(): Promise<IdentityReview[]> {
	const raw = await api('/api/v1/admin/identity-reviews');
	return readArray(raw, 'reviews').map((item) => ({
		verificationId: readString(item, 'verification_id'),
		inquiryId: readString(item, 'persona_inquiry_id'),
		reasons: readArray(item, 'reasons').filter((reason) => typeof reason === 'string'),
		completedAt: readString(item, 'completed_at'),
		newName: readString(item, 'new_name'),
		previousName: readString(item, 'previous_name')
	}));
}

export async function decideIdentityReview(
	verificationId: string,
	decision: Decision
): Promise<void> {
	await api(`/api/v1/admin/identity-reviews/${encodeURIComponent(verificationId)}/decision`, {
		method: 'POST',
		body: { decision }
	});
}
