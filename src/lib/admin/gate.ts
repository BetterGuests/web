import { readField } from '../api/json.ts';

export const ADMIN_PATH = '/admin';
export const SESSION_CHECK_PATH = '/session-check';
export const RECHECKED_PARAM = 'rechecked';

// The router decodes the path before matching a route, so the guard must too:
// otherwise /%61dmin reaches the admin pages without the admin check.
export function isAdminPath(pathname: string): boolean {
	const path = decodedPath(pathname);
	return path === ADMIN_PATH || path.startsWith(`${ADMIN_PATH}/`);
}

export function isAdminRoute(routeId: string | null): boolean {
	return routeId !== null && (routeId === ADMIN_PATH || routeId.startsWith(`${ADMIN_PATH}/`));
}

function decodedPath(pathname: string): string {
	try {
		return decodeURI(pathname);
	} catch {
		return pathname;
	}
}

export function safeAdminReturn(next: string | null): string {
	if (!next?.startsWith('/') || next.startsWith('//')) return ADMIN_PATH;
	const url = new URL(next, 'http://local');
	return isAdminPath(url.pathname) ? `${url.pathname}${url.search}` : ADMIN_PATH;
}

export type AdminVerdict = 'admin' | 'recheck' | 'hidden';

const SESSION_COOKIE = '__session';
const EXPIRED_TOKEN = 401;
const NOT_ALLOWED = 403;

export async function isHiddenFromViewer(askIsAdmin: () => Promise<boolean>): Promise<boolean> {
	try {
		return !(await askIsAdmin());
	} catch (error) {
		return readField(error, 'status') === NOT_ALLOWED;
	}
}

export function sessionTokenFrom(
	cookies: readonly { name: string; value: string }[]
): string | null {
	const exact = cookies.find((cookie) => cookie.name === SESSION_COOKIE && cookie.value);
	const suffixed = cookies.find(
		(cookie) => cookie.name.startsWith(`${SESSION_COOKIE}_`) && cookie.value
	);
	return (exact ?? suffixed)?.value ?? null;
}

export async function adminVerdict(
	token: string | null,
	askServer: (token: string) => Promise<Response>
): Promise<AdminVerdict> {
	if (!token) return 'hidden';
	let response: Response;
	try {
		response = await askServer(token);
	} catch {
		return 'hidden';
	}
	if (response.status === EXPIRED_TOKEN) return 'recheck';
	if (!response.ok) return 'hidden';
	const body: unknown = await response.json().catch(() => null);
	const admin = typeof body === 'object' && body !== null && 'admin' in body && body.admin === true;
	return admin ? 'admin' : 'hidden';
}
