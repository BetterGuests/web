import { api } from '#lib/api/api.ts';
import { readArray, readBoolean, readString } from '#lib/api/json.ts';
import type { Decision } from '#lib/api/proofs.ts';

export interface IdentityReview {
	readonly verificationId: string;
	readonly inquiryId: string;
	readonly reasons: string[];
	readonly completedAt: string;
	readonly newName: string;
	readonly previousName: string;
}

const SHORT_REASON_LABELS: Record<string, string> = {
	name_changed: 'Name changed',
	name_unconfirmed: 'Name not read',
	id_unreadable: 'ID not read',
	under_age: 'Under 18',
	duplicate_identity: 'On another account',
	previously_declined: 'Declined before'
};

export function shortReasonLabel(reason: string): string {
	return SHORT_REASON_LABELS[reason] ?? 'Look closer';
}

export interface RejectedIdentityReview extends IdentityReview {
	readonly rejectedAt: string;
	readonly automatic: boolean;
	readonly erased: boolean;
}

function parseReview(item: unknown): IdentityReview {
	return {
		verificationId: readString(item, 'verification_id'),
		inquiryId: readString(item, 'persona_inquiry_id'),
		reasons: readArray(item, 'reasons').filter((reason) => typeof reason === 'string'),
		completedAt: readString(item, 'completed_at'),
		newName: readString(item, 'new_name'),
		previousName: readString(item, 'previous_name')
	};
}

export async function listIdentityReviews(): Promise<IdentityReview[]> {
	return readArray(await api('/api/v1/admin/identity-reviews'), 'reviews').map(parseReview);
}

export async function listRejectedIdentityReviews(): Promise<RejectedIdentityReview[]> {
	const raw = await api('/api/v1/admin/identity-reviews?status=rejected');
	return readArray(raw, 'reviews').map((item) => ({
		...parseReview(item),
		rejectedAt: readString(item, 'rejected_at'),
		automatic: readBoolean(item, 'automatic'),
		erased: readBoolean(item, 'erased')
	}));
}

export interface PersonaHeldCheck {
	readonly verificationId: string;
	readonly accountId: string;
	readonly inquiryId: string;
	readonly markedAt: string;
}

export async function listPersonaHeldChecks(): Promise<PersonaHeldCheck[]> {
	const raw = await api('/api/v1/admin/identity-reviews?status=persona');
	return readArray(raw, 'reviews')
		.map((item) => ({
			verificationId: readString(item, 'verification_id'),
			accountId: readString(item, 'account_id'),
			inquiryId: readString(item, 'persona_inquiry_id'),
			markedAt: readString(item, 'marked_at')
		}))
		.filter((check) => check.markedAt !== '');
}

export async function overturnIdentityReview(verificationId: string, note: string): Promise<void> {
	await api(`/api/v1/admin/identity-reviews/${encodeURIComponent(verificationId)}/overturn`, {
		method: 'POST',
		body: { note }
	});
}

export async function eraseIdentityReview(verificationId: string): Promise<void> {
	await api(`/api/v1/admin/identity-reviews/${encodeURIComponent(verificationId)}/erase`, {
		method: 'POST'
	});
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

export type ReviewRole = 'this' | 'previous' | 'other_account';

export interface ReviewedID {
	readonly role: ReviewRole;
	readonly available: boolean;
	readonly name: string;
	readonly birthDate: string;
	readonly idClass: string;
	readonly countryCode: string;
	readonly expiresOn: string;
	readonly frontPhotoUrl: string;
	readonly backPhotoUrl: string;
	readonly selfiePhotoUrl: string;
}

const ROLES: readonly ReviewRole[] = ['this', 'previous', 'other_account'];

const ROLE_LABELS: Record<ReviewRole, string> = {
	this: 'This ID',
	previous: 'Last ID on this account',
	other_account: 'Same identity on another account'
};

const ID_CLASS_LABELS: Record<string, string> = {
	dl: 'Driver’s license',
	pp: 'Passport',
	id: 'ID card',
	pc: 'Passport card',
	rp: 'Residence permit',
	visa: 'Visa'
};

export function roleLabel(role: ReviewRole): string {
	return ROLE_LABELS[role];
}

export function idClassLabel(idClass: string): string {
	return ID_CLASS_LABELS[idClass] ?? idClass.toUpperCase();
}

function readRole(value: unknown): ReviewRole {
	const role = readString(value, 'role');
	return ROLES.find((known) => known === role) ?? 'this';
}

export async function previewIdentityReview(verificationId: string): Promise<ReviewedID[]> {
	const raw = await api(
		`/api/v1/admin/identity-reviews/${encodeURIComponent(verificationId)}/preview`
	);
	return readArray(raw, 'ids').map((item) => ({
		role: readRole(item),
		available: readBoolean(item, 'available'),
		name: readString(item, 'name'),
		birthDate: readString(item, 'birth_date'),
		idClass: readString(item, 'id_class'),
		countryCode: readString(item, 'country_code'),
		expiresOn: readString(item, 'expires_on'),
		frontPhotoUrl: readString(item, 'front_photo_url'),
		backPhotoUrl: readString(item, 'back_photo_url'),
		selfiePhotoUrl: readString(item, 'selfie_photo_url')
	}));
}
