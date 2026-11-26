import { ApiError, api } from '#lib/api/api.ts';
import { fullIdName } from '#lib/api/idName.ts';
import {
	isRecord,
	readArray,
	readBoolean,
	readNumber,
	readOptionalString,
	readString
} from '#lib/api/json.ts';
import type { AttachmentKind, DocumentType, Relationship } from '#lib/api/authority.ts';
import { authorityRule } from '#lib/api/authority.ts';
import type { Inquiry } from '#lib/auth/types.ts';

export type { DocumentType };
export type ProofStatus = 'submitted' | 'approved' | 'rejected';

export const DOCUMENT_TYPES: readonly { value: DocumentType; label: string }[] = [
	{ value: 'utility_bill', label: 'Utility bill' },
	{ value: 'deed', label: 'Deed' },
	{ value: 'lease', label: 'Lease' },
	{ value: 'property_tax_bill', label: 'Property tax bill' }
];

export const ACCEPTED_TYPES = [
	'application/pdf',
	'image/jpeg',
	'image/png',
	'image/webp',
	'image/heic'
] as const;

export const MAX_DOCUMENT_BYTES = 15 * 1024 * 1024;

export interface ProofSummary {
	readonly id: string;
	readonly documentType: DocumentType;
	readonly status: ProofStatus;
	readonly rejectionReason?: string;
	readonly createdAt: string;
}

export interface ReviewItem {
	readonly id: string;
	readonly listingId: string;
	readonly hostId: string;
	readonly documentType: DocumentType;
	readonly contentType: string;
	readonly sizeBytes: number;
	readonly createdAt: string;
	readonly listingTitle: string;
	readonly address: string;
	readonly idName?: string;
	readonly documentUrl?: string;
	readonly personaInquiryId?: string;
	readonly relationship: Relationship;
	readonly relationshipLabel: string;
	readonly ownerName?: string;
	readonly ownerContact?: string;
	readonly expiresOn?: string;
	readonly attachments: readonly ReviewAttachment[];
}

export interface ReviewAttachment {
	readonly label: string;
	readonly url?: string;
}

interface UploadTicket {
	readonly uploadUrl: string;
	readonly objectKey: string;
	readonly contentType: string;
}

export type Decision = 'approve' | 'reject';

function parseDocumentType(value: string): DocumentType {
	return DOCUMENT_TYPES.find((type) => type.value === value)?.value ?? 'utility_bill';
}

function parseStatus(value: string): ProofStatus {
	return value === 'approved' || value === 'rejected' ? value : 'submitted';
}

export function documentLabel(type: DocumentType): string {
	return DOCUMENT_TYPES.find((entry) => entry.value === type)?.label ?? 'Document';
}

function parseSummary(raw: unknown): ProofSummary {
	return {
		id: readString(raw, 'id'),
		documentType: parseDocumentType(readString(raw, 'document_type')),
		status: parseStatus(readString(raw, 'status')),
		rejectionReason: readOptionalString(raw, 'rejection_reason'),
		createdAt: readString(raw, 'created_at')
	};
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
		address,
		idName: fullIdName({
			first: readOptionalString(raw, 'id_first_name'),
			middle: readOptionalString(raw, 'id_middle_name'),
			last: readOptionalString(raw, 'id_last_name'),
			suffix: readOptionalString(raw, 'id_name_suffix')
		}),
		documentUrl: readOptionalString(raw, 'document_url'),
		personaInquiryId: readOptionalString(raw, 'persona_inquiry_id'),
		relationship: rule.value,
		relationshipLabel: rule.label,
		ownerName: readOptionalString(raw, 'owner_name'),
		ownerContact: readOptionalString(raw, 'owner_contact'),
		expiresOn: readOptionalString(raw, 'authority_expires_on'),
		attachments
	};
}

export async function fetchIsAdmin(): Promise<boolean> {
	return readBoolean(await api('/api/v1/admin/me'), 'admin');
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

export interface ProofState {
	readonly proof: ProofSummary | null;
	readonly personaCheck: boolean;
}

export async function fetchProofState(listingId: string): Promise<ProofState> {
	const json = await api(`/api/v1/listings/${encodeURIComponent(listingId)}/proof`);
	const proof = isRecord(json) ? json.proof : null;
	return {
		proof: proof ? parseSummary(proof) : null,
		personaCheck: readBoolean(json, 'persona_check')
	};
}

export async function fetchProofStatus(listingId: string): Promise<ProofSummary | null> {
	return (await fetchProofState(listingId)).proof;
}

export async function startDocumentCheck(
	listingId: string,
	documentType: DocumentType
): Promise<Inquiry> {
	const json = await api(`/api/v1/listings/${encodeURIComponent(listingId)}/proof/inquiries`, {
		method: 'POST',
		body: { document_type: documentType }
	});
	return {
		inquiryId: readString(json, 'inquiry_id'),
		sessionToken: readString(json, 'session_token')
	};
}

async function requestUpload(listingId: string, file: File): Promise<UploadTicket> {
	const json = await api(`/api/v1/listings/${encodeURIComponent(listingId)}/proof/uploads`, {
		method: 'POST',
		body: { content_type: file.type, size_bytes: file.size }
	});
	return {
		uploadUrl: readString(json, 'upload_url'),
		objectKey: readString(json, 'object_key'),
		contentType: readString(json, 'content_type')
	};
}

async function putToStorage(ticket: UploadTicket, file: File): Promise<void> {
	let response: Response;
	try {
		response = await fetch(ticket.uploadUrl, {
			method: 'PUT',
			headers: { 'Content-Type': ticket.contentType },
			body: file
		});
	} catch {
		throw new ApiError(0, 'The upload did not finish. Check your connection and try again.');
	}
	if (!response.ok) throw new ApiError(response.status, 'The upload was refused.');
}

async function storeFile(listingId: string, file: File): Promise<string> {
	const ticket = await requestUpload(listingId, file);
	await putToStorage(ticket, file);
	return ticket.objectKey;
}

export interface AuthorityUpload {
	readonly relationship: Relationship;
	readonly documentType: DocumentType;
	readonly file: File;
	readonly attachments: readonly { readonly kind: AttachmentKind; readonly file: File }[];
	readonly ownerName: string;
	readonly ownerContact: string;
	readonly expiresOn: string;
}

export async function uploadProof(
	listingId: string,
	upload: AuthorityUpload
): Promise<ProofSummary> {
	const objectKey = await storeFile(listingId, upload.file);
	const attachments: { kind: AttachmentKind; object_key: string }[] = [];
	for (const attachment of upload.attachments) {
		attachments.push({
			kind: attachment.kind,
			object_key: await storeFile(listingId, attachment.file)
		});
	}
	const json = await api(`/api/v1/listings/${encodeURIComponent(listingId)}/proof`, {
		method: 'POST',
		body: {
			relationship: upload.relationship,
			document_type: upload.documentType,
			object_key: objectKey,
			attachments,
			owner_name: upload.ownerName,
			owner_contact: upload.ownerContact,
			authority_expires_on: upload.expiresOn
		}
	});
	return parseSummary(json);
}

export function acceptedFile(file: File): string | null {
	if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
		return 'Choose a PDF or an image (JPG, PNG, WebP, HEIC).';
	}
	if (file.size > MAX_DOCUMENT_BYTES) return 'That file is over 15 MB.';
	if (file.size === 0) return 'That file is empty.';
	return null;
}
