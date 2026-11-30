// Native ID check client. Talks only to the main API's /api/v1/identity
// routes. Nothing here is written to browser storage: these paths are on the
// never-cached list (readCachePolicy.ts), photos are sent as request bodies and
// never kept, and the phone link token only ever lives in memory.
import { api, apiAbsoluteUrl, ApiError, authToken } from '#lib/api/api.ts';
import { isRecord, readArray, readBoolean, readNumber, readString } from '#lib/api/json.ts';
import { POLICY_VERSION } from '#lib/identity/disclosure.ts';
import type {
	DocumentType,
	IdSession,
	PhotoQuality,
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
		documentExpiresMonth: readString(raw, 'document_expires_month')
	};
}

function parseQuality(raw: unknown): PhotoQuality {
	return { problems: isRecord(raw) ? strings(raw, 'Problems') : [] };
}

export async function startSession(consent: boolean): Promise<Started> {
	const raw = await api(`${BASE}/sessions`, {
		method: 'POST',
		body: { consent, policy_version: POLICY_VERSION }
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

export async function submitSession(id: string): Promise<IdSession> {
	return parseSession(
		await api(`${BASE}/sessions/${encodeURIComponent(id)}/submit`, { method: 'POST' })
	);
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
	let message = fallback;
	try {
		const json: unknown = await response.json();
		message = readString(json, 'error') || fallback;
	} catch {
		// keep the fallback
	}
	return new ApiError(response.status, message);
}

/** Sends one photo. The server re-encodes it and removes any metadata. */
export async function uploadSide(
	id: string,
	documentType: DocumentType,
	side: Side,
	photo: Blob
): Promise<{ session: IdSession; quality: PhotoQuality }> {
	const query = new URLSearchParams({ side, document_type: documentType });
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

// Team review.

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
		documents: readArray(raw, 'documents').map(parseDocument)
	};
}

/** One photo for a reviewer. Every view is recorded by the server. */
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
