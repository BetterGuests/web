import { api } from '#lib/api.js';

const PERSONA_SDK_URL = 'https://cdn.withpersona.com/dist/persona-v5.10.0.js';
const START_PATH = '/api/v1/verification/inquiries';
const STATUS_PATH = '/api/v1/verification/status';
const FIRST_PRINTABLE_CODE = 32;

/** @type {Promise<any> | null} */
let sdkPromise = null;

/**
 * @typedef {Object} Inquiry
 * @property {string} inquiryId
 * @property {string} sessionToken
 */

/**
 * @param {string | null | undefined} raw
 * @returns {string | null}
 */
export function safeNextPath(raw) {
	if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return null;
	if ([...raw].some((char) => char.charCodeAt(0) < FIRST_PRINTABLE_CODE)) return null;
	return raw;
}

/** @returns {Promise<any>} */
export function loadPersonaSdk() {
	const existing = /** @type {any} */ (window).Persona;
	if (existing) return Promise.resolve(existing);
	sdkPromise ??= new Promise((resolve, reject) => {
		const script = document.createElement('script');
		script.src = PERSONA_SDK_URL;
		script.crossOrigin = 'anonymous';
		script.onload = () => resolve(/** @type {any} */ (window).Persona);
		script.onerror = () => {
			sdkPromise = null;
			script.remove();
			reject(new Error('We could not load the ID check. Check your connection and try again.'));
		};
		document.head.append(script);
	});
	return sdkPromise;
}

/**
 * @param {{ replace?: boolean }} [options]
 * @returns {Promise<Inquiry>}
 */
export async function startInquiry({ replace = false } = {}) {
	const raw = await api(replace ? `${START_PATH}?replace=true` : START_PATH, { method: 'POST' });
	return { inquiryId: raw.inquiry_id, sessionToken: raw.session_token };
}

/**
 * @typedef {'none' | 'created' | 'pending' | 'needs_review' | 'completed' | 'failed' | 'declined' | 'expired' | 'stale'} VerificationStatus
 */

/** @returns {Promise<{ status: VerificationStatus, verified: boolean }>} */
export async function getVerificationStatus() {
	const raw = await api(STATUS_PATH);
	return { status: raw.status, verified: Boolean(raw.verified) };
}

/**
 * @typedef {Object} FlowHandlers
 * @property {(status: string) => void} onComplete
 * @property {() => void} onCancel
 * @property {(message: string) => void} onError
 */

/**
 * @param {{ environmentId: string, inquiry: Inquiry } & FlowHandlers} options
 */
export async function openIdentityFlow({ environmentId, inquiry, onComplete, onCancel, onError }) {
	const Persona = await loadPersonaSdk();
	const client = new Persona.Client({
		environmentId,
		inquiryId: inquiry.inquiryId,
		sessionToken: inquiry.sessionToken,
		onReady: () => client.open(),
		onComplete: (/** @type {{ status: string }} */ result) => {
			client.destroy();
			onComplete(result.status);
		},
		onCancel: () => onCancel(),
		onError: () => onError('The ID check had a problem. Try again.')
	});
	return client;
}
