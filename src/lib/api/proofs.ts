import { api } from '#lib/api/api.ts';
import { fullIdName } from '#lib/api/idName.ts';
import {
	isRecord,
	readArray,
	readBoolean,
	readNumber,
	readOptionalString,
	readString
} from '#lib/api/json.ts';
import type { DocumentType, Relationship } from '#lib/api/authority.ts';
import { authorityRule } from '#lib/api/authority.ts';

export type { DocumentType };

export const DOCUMENT_TYPES: readonly { value: DocumentType; label: string }[] = [
	{ value: 'utility_bill', label: 'Utility bill' },
	{ value: 'deed', label: 'Deed' },
	{ value: 'lease', label: 'Lease' },
	{ value: 'property_tax_bill', label: 'Property tax bill' }
];

export interface ReviewItem {
	readonly id: string;
	readonly listingId: string;
	readonly hostId: string;
	readonly documentType: DocumentType;
	readonly contentType: string;
	readonly sizeBytes: number;
	readonly createdAt: string;
	readonly listingTitle: string;
	readonly hostName?: string;
	readonly coverPhotoUrl?: string;
	readonly reviewedAt?: string;
	readonly autoApproved: boolean;
	readonly ownListing: boolean;
	readonly scan?: DocumentScan;
	readonly address: string;
	readonly idName?: string;
	readonly documentUrl?: string;
	readonly relationship: Relationship;
	readonly relationshipLabel: string;
	readonly ownerName?: string;
	readonly ownerContact?: string;
	readonly expiresOn?: string;
	readonly attachments: readonly ReviewAttachment[];
	readonly rejectionReason?: string;
	readonly withdrawn: boolean;
	readonly erasing: boolean;
	readonly overturnNote?: string;
}

export interface DocumentScan {
	readonly foundName?: string;
	readonly nameVerdict: string;
	readonly addressMatched: boolean;
	readonly error?: string;
	readonly scannedAt: string;
}

function parseScan(raw: unknown): DocumentScan | undefined {
	if (!isRecord(raw) || !isRecord(raw.scan)) return undefined;
	return {
		foundName: readOptionalString(raw.scan, 'found_name'),
		nameVerdict: readString(raw.scan, 'name_verdict'),
		addressMatched: raw.scan.address_matched === true,
		error: readOptionalString(raw.scan, 'error'),
		scannedAt: readString(raw.scan, 'scanned_at')
	};
}

export interface ReviewAttachment {
	readonly label: string;
	readonly url?: string;
}

export type Decision = 'approve' | 'reject';

function parseDocumentType(value: string): DocumentType {
	return DOCUMENT_TYPES.find((type) => type.value === value)?.value ?? 'utility_bill';
}

export function documentLabel(type: DocumentType): string {
	return DOCUMENT_TYPES.find((entry) => entry.value === type)?.label ?? 'Document';
}

function parseReviewItem(raw: unknown): ReviewItem {
	const rule = authorityRule(readString(raw, 'relationship'));
	const attachments = readArray(raw, 'attachments').map((entry) => {
		const kind = readString(entry, 'kind');
		return {
			label: rule.attachments.find((known) => known.kind === kind)?.label ?? 'Supporting file',
			url: readOptionalString(entry, 'url')
		};
	});
	const address = [
		readString(raw, 'address_line1'),
		readString(raw, 'address_line2'),
		readString(raw, 'city'),
		readString(raw, 'region'),
		readString(raw, 'postal_code'),
		readString(raw, 'country_code')
	]
		.filter(Boolean)
		.join(', ');
	return {
		id: readString(raw, 'id'),
		listingId: readString(raw, 'listing_id'),
		hostId: readString(raw, 'host_id'),
		documentType: parseDocumentType(readString(raw, 'document_type')),
		contentType: readString(raw, 'content_type'),
		sizeBytes: readNumber(raw, 'size_bytes'),
		createdAt: readString(raw, 'created_at'),
		listingTitle: readString(raw, 'listing_title'),
		hostName: readOptionalString(raw, 'host_name'),
		coverPhotoUrl: readOptionalString(raw, 'cover_photo_url'),
		reviewedAt: readOptionalString(raw, 'reviewed_at'),
		autoApproved: isRecord(raw) && raw.auto_approved === true,
		ownListing: isRecord(raw) && raw.own_listing === true,
		scan: parseScan(raw),
		address,
		idName: fullIdName({
			first: readOptionalString(raw, 'id_first_name'),
			middle: readOptionalString(raw, 'id_middle_name'),
			last: readOptionalString(raw, 'id_last_name'),
			suffix: readOptionalString(raw, 'id_name_suffix')
		}),
		documentUrl: readOptionalString(raw, 'document_url'),
		relationship: rule.value,
		relationshipLabel: rule.label,
		ownerName: readOptionalString(raw, 'owner_name'),
		ownerContact: readOptionalString(raw, 'owner_contact'),
		expiresOn: readOptionalString(raw, 'authority_expires_on'),
		attachments,
		rejectionReason: readOptionalString(raw, 'rejection_reason'),
		withdrawn: isRecord(raw) && raw.withdrawn === true,
		erasing: isRecord(raw) && raw.erasing === true,
		overturnNote: readOptionalString(raw, 'overturn_note')
	};
}

export async function fetchIsAdmin(fetchImpl?: typeof fetch): Promise<boolean> {
	return readBoolean(await api('/api/v1/admin/me', { fetch: fetchImpl }), 'admin');
}

export async function listSubmittedProofs(): Promise<ReviewItem[]> {
	const json = await api('/api/v1/admin/property-proofs');
	return readArray(json, 'proofs').map(parseReviewItem);
}

export async function decideProof(id: string, decision: Decision, reason = ''): Promise<void> {
	await api(`/api/v1/admin/property-proofs/${encodeURIComponent(id)}/decision`, {
		method: 'POST',
		body: { decision, reason }
	});
}

export async function listApprovedProofs(): Promise<ReviewItem[]> {
	const json = await api('/api/v1/admin/property-proofs?status=approved');
	return readArray(json, 'proofs').map(parseReviewItem);
}

export async function revokeProof(id: string, reason: string): Promise<void> {
	await api(`/api/v1/admin/property-proofs/${encodeURIComponent(id)}/revoke`, {
		method: 'POST',
		body: { reason }
	});
}

export async function listRejectedProofs(): Promise<ReviewItem[]> {
	const json = await api('/api/v1/admin/property-proofs?status=rejected');
	return readArray(json, 'proofs').map(parseReviewItem);
}

export async function overturnProof(id: string, note: string): Promise<void> {
	await api(`/api/v1/admin/property-proofs/${encodeURIComponent(id)}/overturn`, {
		method: 'POST',
		body: { note }
	});
}

export async function eraseProof(id: string): Promise<void> {
	await api(`/api/v1/admin/property-proofs/${encodeURIComponent(id)}/erase`, { method: 'POST' });
}
