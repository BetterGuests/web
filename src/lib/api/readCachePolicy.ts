const CACHED_ROOTS = [
	'/api/v1/listings',
	'/api/v1/conversations',
	'/api/v1/bookings',
	'/api/v1/notifications',
	'/api/v1/reviews',
	'/api/v1/hosting',
	'/api/v1/profile'
];

// ID check reads are never kept in browser storage (privacy: no ID data on the device).
const NEVER_CACHED = ['/api/v1/hosting/payouts', '/api/v1/identity', '/api/v1/admin/identity'];

const REQUEST_TIMEOUT = 408;
const TOO_MANY_REQUESTS = 429;
const SERVER_ERROR = 500;

export const SAVED_COPY_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

function under(path: string, root: string): boolean {
	return path === root || path.startsWith(`${root}/`) || path.startsWith(`${root}?`);
}

export function isCacheableRead(method: string, path: string): boolean {
	if (method !== 'GET') return false;
	if (NEVER_CACHED.some((root) => under(path, root))) return false;
	return CACHED_ROOTS.some((root) => under(path, root));
}

export function shouldUseSavedCopy(status: number): boolean {
	return (
		status === 0 ||
		status === REQUEST_TIMEOUT ||
		status === TOO_MANY_REQUESTS ||
		status >= SERVER_ERROR
	);
}

export function isFreshEnough(savedAt: number, now: number): boolean {
	return now - savedAt <= SAVED_COPY_MAX_AGE_MS;
}

export function savedCopyKey(scope: string, path: string): string {
	return `https://saved-reads.invalid/${encodeURIComponent(scope)}${path}`;
}
