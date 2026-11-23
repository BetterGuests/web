import type { AttemptStore, Celebration, CelebrationUser } from '#lib/auth/types.ts';

const STORAGE_KEY = 'bg.auth.attempt';

export const NEW_ACCOUNT_WINDOW_MS = 10 * 60 * 1000;
export const MARKER_LIFETIME_MS = 30 * 60 * 1000;

function defaultStorage(): AttemptStore | null {
	try {
		return typeof sessionStorage === 'undefined' ? null : sessionStorage;
	} catch {
		return null;
	}
}

export function markAuthAttempt(
	storage: AttemptStore | null = defaultStorage(),
	now: number = Date.now()
): void {
	try {
		storage?.setItem(STORAGE_KEY, String(now));
	} catch {
		return;
	}
}

function takeMarker(storage: AttemptStore): number {
	try {
		const raw = storage.getItem(STORAGE_KEY);
		storage.removeItem(STORAGE_KEY);
		return Number(raw);
	} catch {
		return Number.NaN;
	}
}

export function claimCelebration(
	user: CelebrationUser,
	storage: AttemptStore | null = defaultStorage(),
	now: number = Date.now()
): Celebration | null {
	if (!storage) return null;
	const markedAt = takeMarker(storage);
	if (!Number.isFinite(markedAt) || markedAt <= 0) return null;
	if (now - markedAt > MARKER_LIFETIME_MS) return null;
	const createdAt = user.createdAt ? new Date(user.createdAt).getTime() : Number.NaN;
	const isNew = Number.isFinite(createdAt) && now - createdAt <= NEW_ACCOUNT_WINDOW_MS;
	return isNew ? 'new' : 'back';
}
