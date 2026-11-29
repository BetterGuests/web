import { browser } from '$app/env';
import { API_BASE_URL } from '$app/env/public';
import { browserClerk } from '#lib/auth/clerk.ts';
import type { Clerk } from '#lib/auth/types.ts';
import { signInStartup } from '#lib/auth/signInStartup.ts';
import { readField, readString } from '#lib/api/json.ts';
import { recallRead, rememberRead } from '#lib/api/readCache.ts';
import { isCacheableRead, shouldUseSavedCopy } from '#lib/api/readCachePolicy.ts';
import { InFlight } from '#lib/api/inFlight.ts';
import { isSuspendedRefusal } from '#lib/auth/suspended.ts';
import { suspension } from '#lib/auth/suspension.svelte.ts';
import type { ApiFailure, ApiOptions } from '#lib/api/types.ts';

const CLERK_WAIT_MS = 5000;
const CLERK_POLL_MS = 50;

let apiBaseUrl = withoutTrailingSlash(API_BASE_URL);
const sharedReads = new InFlight<unknown>();

export class ApiError extends Error {
	readonly status: number;
	readonly code: string;

	constructor(status: number, message: string, code = '') {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.code = code;
	}
}

function withoutTrailingSlash(url: string): string {
	return url.replace(/\/+$/, '');
}

export function setApiBaseUrl(url: string | undefined | null): void {
	apiBaseUrl = withoutTrailingSlash(url?.length ? url : API_BASE_URL);
}

async function readyClerk(): Promise<Clerk | null> {
	if (!browser || signInStartup.cannotAnswerYet()) return null;
	const deadline = Date.now() + CLERK_WAIT_MS;
	while (Date.now() < deadline) {
		const clerk = browserClerk();
		if (clerk?.loaded) return clerk;
		await new Promise((resolve) => setTimeout(resolve, CLERK_POLL_MS));
	}
	return null;
}

async function sessionToken(): Promise<string | null> {
	const clerk = await readyClerk();
	return (await clerk?.session?.getToken()) ?? null;
}

export function authToken(): Promise<string | null> {
	return sessionToken();
}

export function apiAbsoluteUrl(path: string): string {
	return `${apiBaseUrl}${path}`;
}

export function apiWebSocketUrl(path: string): string {
	return `${apiBaseUrl.replace(/^http/, 'ws')}${path}`;
}

export function signedInNow(): boolean {
	if (!browser) return false;
	const clerk = browserClerk();
	return Boolean(clerk?.loaded && clerk.session);
}

export async function isSignedIn(): Promise<boolean> {
	const clerk = await readyClerk();
	return Boolean(clerk?.session);
}

function parseJson(text: string): unknown {
	try {
		return text ? (JSON.parse(text) as unknown) : null;
	} catch {
		return null;
	}
}

export function api(path: string, options: ApiOptions = {}): Promise<unknown> {
	const { method = 'GET', fetch: fetchImpl, signal } = options;
	const shareable = browser && method === 'GET' && !fetchImpl && !signal;
	if (!shareable) return readWithSavedCopy(path, options);
	return sharedReads.share(path, () => readWithSavedCopy(path, options));
}

async function readWithSavedCopy(
	path: string,
	{ method = 'GET', body, fetch: fetchImpl, signal, savedCopy }: ApiOptions
): Promise<unknown> {
	const keepsCopy = browser && isCacheableRead(method, path);
	try {
		const json = await request(path, { method, body, fetch: fetchImpl, signal });
		if (keepsCopy) void rememberRead(path, savedCopy ? savedCopy(json) : json);
		return json;
	} catch (error) {
		if (!keepsCopy || signal?.aborted || !shouldUseSavedCopy(failureOf(error).status)) throw error;
		const saved = await recallRead(path);
		if (!saved) throw error;
		return saved.json;
	}
}

async function request(
	path: string,
	{ method = 'GET', body, fetch: fetchImpl, signal }: ApiOptions
): Promise<unknown> {
	const doFetch = fetchImpl ?? fetch;
	const headers: Record<string, string> = { Accept: 'application/json' };
	const token = await sessionToken();
	if (token) headers.Authorization = `Bearer ${token}`;
	if (body !== undefined) headers['Content-Type'] = 'application/json';

	let response: Response;
	try {
		response = await doFetch(`${apiBaseUrl}${path}`, {
			method,
			headers,
			body: body === undefined ? undefined : JSON.stringify(body),
			signal
		});
	} catch {
		throw new ApiError(0, 'We could not reach the server.');
	}

	if (response.status === 204) return null;

	const text = await response.text();
	const json = parseJson(text);

	if (!response.ok) {
		const code = readString(json, 'code');
		if (browser && isSuspendedRefusal(response.status, code)) suspension.active = true;
		throw new ApiError(
			response.status,
			readString(json, 'error') || response.statusText || 'Request failed',
			code
		);
	}
	return json;
}

export async function apiParsed<T>(
	path: string,
	options: ApiOptions,
	parse: (json: unknown) => T
): Promise<T> {
	return parse(await api(path, options));
}

export function failureOf(error: unknown): ApiFailure {
	const status = readField(error, 'status');
	const message = readField(error, 'message');
	return {
		status: typeof status === 'number' ? status : 0,
		message: typeof message === 'string' ? message : ''
	};
}
