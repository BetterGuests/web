import { browser } from '$app/env';

const DEFAULT_API_BASE_URL = 'http://localhost:8080';
const CLERK_WAIT_MS = 5000;
const CLERK_POLL_MS = 50;

let apiBaseUrl = DEFAULT_API_BASE_URL;

export class ApiError extends Error {
	/**
	 * @param {number} status
	 * @param {string} message
	 * @param {string} [code]
	 */
	constructor(status, message, code = '') {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.code = code;
	}
}

/** @param {string | undefined | null} url */
export function setApiBaseUrl(url) {
	apiBaseUrl = (url || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
}

/** @returns {Promise<any>} */
async function readyClerk() {
	if (!browser) return null;
	const deadline = Date.now() + CLERK_WAIT_MS;
	while (Date.now() < deadline) {
		const clerk = /** @type {any} */ (window).Clerk;
		if (clerk?.loaded) return clerk;
		await new Promise((resolve) => setTimeout(resolve, CLERK_POLL_MS));
	}
	return null;
}

/** @returns {Promise<string | null>} */
async function sessionToken() {
	const clerk = await readyClerk();
	return (await clerk?.session?.getToken()) ?? null;
}

/** @returns {Promise<boolean>} */
export async function isSignedIn() {
	const clerk = await readyClerk();
	return Boolean(clerk?.session);
}

/** @param {string} text */
function parseJson(text) {
	try {
		return text ? JSON.parse(text) : null;
	} catch {
		return null;
	}
}

/**
 * @param {string} path
 * @param {{ method?: string, body?: unknown, fetch?: typeof fetch }} [options]
 * @returns {Promise<any>}
 */
export async function api(path, { method = 'GET', body, fetch: fetchImpl } = {}) {
	const doFetch = fetchImpl ?? fetch;
	/** @type {Record<string, string>} */
	const headers = { Accept: 'application/json' };
	const token = await sessionToken();
	if (token) headers.Authorization = `Bearer ${token}`;
	if (body !== undefined) headers['Content-Type'] = 'application/json';

	let response;
	try {
		response = await doFetch(`${apiBaseUrl}${path}`, {
			method,
			headers,
			body: body === undefined ? undefined : JSON.stringify(body)
		});
	} catch {
		throw new ApiError(0, 'We could not reach the server.');
	}

	if (response.status === 204) return null;

	const text = await response.text();
	const json = parseJson(text);

	if (!response.ok) {
		throw new ApiError(
			response.status,
			json?.error || response.statusText || 'Request failed',
			json?.code ?? ''
		);
	}
	return json;
}
