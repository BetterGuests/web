import type { UrlLike } from '#lib/auth/types.ts';

export const SIGN_IN_PATH = '/sign-in';
export const SSO_CALLBACK_PATH = '/sign-in/sso-callback';
export const DEFAULT_DESTINATION = '/';

const AUTH_PATH_PREFIXES = ['/sign-in', '/sign-up'];
const FIRST_PRINTABLE_CODE = 32;

export function safeNextPath(raw: string | null | undefined): string | null {
	if (!raw?.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return null;
	for (const char of raw) {
		if (char.charCodeAt(0) < FIRST_PRINTABLE_CODE) return null;
	}
	return raw;
}

export function isAuthPath(path: string): boolean {
	return AUTH_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export function returnPath(next: string | null): string {
	if (next) return next;
	const { pathname, search } = window.location;
	return isAuthPath(pathname) ? DEFAULT_DESTINATION : `${pathname}${search}`;
}

function toSameOriginPath(raw: string, origin: string): string | null {
	try {
		const parsed = new URL(raw, origin);
		return parsed.origin === origin ? `${parsed.pathname}${parsed.search}${parsed.hash}` : null;
	} catch {
		return null;
	}
}

export function resolveDestination(url: UrlLike): string {
	const raw = url.searchParams.get('next') ?? url.searchParams.get('redirect_url');
	if (!raw) return DEFAULT_DESTINATION;
	const candidate = raw.startsWith('/') ? raw : toSameOriginPath(raw, url.origin);
	const safe = safeNextPath(candidate);
	if (!safe || isAuthPath(safe)) return DEFAULT_DESTINATION;
	return safe;
}
