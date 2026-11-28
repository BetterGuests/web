import type { AttemptStore } from './types.ts';

const STORAGE_KEY = 'bg.auth.resumeIdCheck';
const RESUME_LIFETIME_MS = 15 * 60 * 1000;

function defaultStorage(): AttemptStore | undefined {
	try {
		return typeof sessionStorage === 'undefined' ? undefined : sessionStorage;
	} catch {
		return undefined;
	}
}

export function rememberIdResume(
	wanted: boolean,
	storage: AttemptStore | undefined = defaultStorage(),
	now: number = Date.now()
): void {
	try {
		if (wanted) storage?.setItem(STORAGE_KEY, String(now));
		else storage?.removeItem(STORAGE_KEY);
	} catch (failure) {
		console.warn('Could not remember the ID check', failure);
	}
}

export function claimIdResume(
	storage: AttemptStore | undefined = defaultStorage(),
	now: number = Date.now()
): boolean {
	try {
		const markedAt = Number(storage?.getItem(STORAGE_KEY) ?? Number.NaN);
		storage?.removeItem(STORAGE_KEY);
		return now - markedAt <= RESUME_LIFETIME_MS;
	} catch {
		return false;
	}
}
