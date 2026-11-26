export const ADMIN_PATH = '/admin';
export const SESSION_CHECK_PATH = '/session-check';
export const RECHECKED_PARAM = 'rechecked';

export function isAdminPath(pathname: string): boolean {
	return pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`);
}

export function safeAdminReturn(next: string | null): string {
	if (!next?.startsWith('/') || next.startsWith('//')) return ADMIN_PATH;
	const url = new URL(next, 'http://local');
	return isAdminPath(url.pathname) ? `${url.pathname}${url.search}` : ADMIN_PATH;
}

export type AdminVerdict = 'admin' | 'recheck' | 'hidden';

const SESSION_COOKIE = '__session';
const EXPIRED_TOKEN = 401;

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
