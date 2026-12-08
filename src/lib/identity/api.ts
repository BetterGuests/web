import { api, apiAbsoluteUrl, ApiError, authToken } from '#lib/api/api.ts';
import { isRecord, readArray, readBoolean, readNumber, readString } from '#lib/api/json.ts';
import { DOCUMENT_ONLY, parseFaceMatch, requirementsFrom } from '#lib/identity/face.ts';
import { submitPath } from '#lib/identity/issuers.ts';
import type {
	DocumentType,
	IdSession,
	PhotoQuality,
	Requirements,
	ReviewDocument,
	ReviewItem,
	SessionState,
	Side,
	Started
} from '#lib/identity/types.ts';

const BASE = '/api/v1/identity';
const ADMIN = '/api/v1/admin/identity/reviews';

function strings(raw: unknown, key: string): string[] {
	return readArray(raw, key).filter((value): value is string => typeof value === 'string');
}

export function parseSession(raw: unknown): IdSession {
	return {
		id: readString(raw, 'id'),
		state: (readString(raw, 'state') || 'not_started') as SessionState,
		documentType: (readString(raw, 'document_type') || null) as DocumentType | null,
		expiresAt: readString(raw, 'expires_at'),
		assurance: readString(raw, 'assurance'),
		reviewReasons: strings(raw, 'review_reasons'),
		decisionReason: readString(raw, 'decision_reason'),
		sidesUploaded: strings(raw, 'sides_uploaded') as Side[],
		phoneConnected: readBoolean(raw, 'phone_connected'),
		documentsDeleted: readBoolean(raw, 'documents_deleted'),
		issuingCountry: readString(raw, 'issuing_country'),
		issuingRegion: readString(raw, 'issuing_region'),
		documentExpiresMonth: readString(raw, 'document_expires_month'),
		selfieRequired: readBoolean(raw, 'selfie_required')
	};
}

function parseQuality(raw: unknown): PhotoQuality {
	return { problems: isRecord(raw) ? strings(raw, 'Problems') : [] };
}

export async function idRequirements(state = ''): Promise<Requirements> {
	const query = state ? `?${new URLSearchParams({ state }).toString()}` : '';
	try {
		return requirementsFrom(await api(`${BASE}/requirements${query}`));
	} catch (error) {
		if (error instanceof ApiError && error.status === 404) return DOCUMENT_ONLY;
		throw error;
	}
}

export async function startSession(
	consent: boolean,
	policyVersion: string,
	state = '',
	currentState = ''
): Promise<Started> {
	const raw = await api(`${BASE}/sessions`, {
		method: 'POST',
		body: {
			consent,
			policy_version: policyVersion,
			...(state ? { state } : {}),
			...(currentState ? { current_state: currentState } : {})
		}
	});
	const session = isRecord(raw) ? raw.session : undefined;
	return {
		session: parseSession(session),
		handoffToken: readString(raw, 'handoff_token'),
		handoffExpiresAt: readString(raw, 'handoff_expires_at')
	};
}

export async function claimSession(token: string): Promise<IdSession> {
	return parseSession(await api(`${BASE}/sessions/claim`, { method: 'POST', body: { token } }));
}

export async function sessionStatus(id: string, signal?: AbortSignal): Promise<IdSession> {
	return parseSession(await api(`${BASE}/sessions/${encodeURIComponent(id)}/status`, { signal }));
}

export async function latestStatus(): Promise<IdSession> {
	return parseSession(await api(`${BASE}/status`));
}

// submitSession sends the check. issuer is the state that issued a license
// or state ID (required for those; see issuers.ts).
export async function submitSession(id: string, issuer = '', skip = false): Promise<IdSession> {
	return parseSession(await api(submitPath(BASE, id, issuer, skip), { method: 'POST' }));
}

export async function cancelSession(id: string): Promise<IdSession> {
	return parseSession(
		await api(`${BASE}/sessions/${encodeURIComponent(id)}/cancel`, { method: 'POST' })
	);
}

async function authorizedFetch(path: string, init: RequestInit): Promise<Response> {
	const token = await authToken();
	const headers = new Headers(init.headers);
	if (token) headers.set('Authorization', `Bearer ${token}`);
	try {
		return await fetch(apiAbsoluteUrl(path), { ...init, headers, cache: 'no-store' });
	} catch {
		throw new ApiError(0, 'We could not reach the server.');
	}
}

async function failure(response: Response, fallback: string): Promise<ApiError> {
	const json: unknown = await response.json().catch(() => null);
	return new ApiError(response.status, readString(json, 'error') || fallback);
}

export async function uploadSide(
	id: string,
	documentType: DocumentType,
	side: Side,
	photo: Blob,
	issuer = '',
	skip = false
): Promise<{ session: IdSession; quality: PhotoQuality }> {
	const query = new URLSearchParams({ side, document_type: documentType });
	if (issuer) query.set('issuing_region', issuer);
	if (skip) query.set('barcode', 'skip');
	const response = await authorizedFetch(
		`${BASE}/sessions/${encodeURIComponent(id)}/upload?${query}`,
		{ method: 'POST', body: photo, headers: { 'Content-Type': photo.type || 'image/jpeg' } }
	);
	if (!response.ok) throw await failure(response, 'We could not send that photo.');
	const json: unknown = await response.json();
	return {
		session: parseSession(isRecord(json) ? json.session : undefined),
		quality: parseQuality(isRecord(json) ? json.quality : undefined)
	};
}

export async function reviewQueue(): Promise<IdSession[]> {
	return readArray(await api(ADMIN), 'reviews').map(parseSession);
}

function parseDocument(raw: unknown): ReviewDocument {
	return {
		id: readString(raw, 'id'),
		side: readString(raw, 'side') as Side,
		width: readNumber(raw, 'width'),
		height: readNumber(raw, 'height'),
		problems: parseQuality(isRecord(raw) ? raw.quality : undefined).problems,
		deleted: readBoolean(raw, 'deleted')
	};
}

export async function reviewItem(id: string): Promise<ReviewItem> {
	const raw = await api(`${ADMIN}/${encodeURIComponent(id)}`);
	return {
		session: parseSession(isRecord(raw) ? raw.session : undefined),
		documents: readArray(raw, 'documents').map(parseDocument),
		faceMatch: parseFaceMatch(isRecord(raw) ? raw.face_match : undefined)
	};
}

export async function reviewPhoto(id: string, documentId: string): Promise<Blob> {
	const response = await authorizedFetch(
		`${ADMIN}/${encodeURIComponent(id)}/documents/${encodeURIComponent(documentId)}`,
		{ method: 'GET' }
	);
	if (!response.ok) throw await failure(response, 'We could not load that photo.');
	return response.blob();
}

export async function decide(
	id: string,
	action: 'approve' | 'reject' | 'revoke',
	reason: string
): Promise<IdSession> {
	return parseSession(
		await api(`${ADMIN}/${encodeURIComponent(id)}/decision`, {
			method: 'POST',
			body: { action, reason }
		})
	);
}

const MANUAL = '/api/v1/admin/identity/manual-checks';

export interface ManualCheck {
	accountId: string;
	name: string;
	email: string;
	issuer: string;
	requestedAt: string;
}

/** A New Hampshire or Rhode Island guest without a passport asks for a live video check. */
export async function requestManualCheck(issuer: string): Promise<void> {
	await api(`${BASE}/manual-check`, { method: 'POST', body: { issuer } });
}

export async function manualChecks(): Promise<ManualCheck[]> {
	return readArray(await api(MANUAL), 'requests').map((raw) => ({
		accountId: readString(raw, 'account_id'),
		name: readString(raw, 'name'),
		email: readString(raw, 'email'),
		issuer: readString(raw, 'issuer'),
		requestedAt: readString(raw, 'requested_at')
	}));
}

export async function passManualCheck(accountId: string): Promise<void> {
	await api(`${MANUAL}/${encodeURIComponent(accountId)}/verify`, { method: 'POST' });
}
