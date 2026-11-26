import { browser } from '$app/env';
import { browserClerk } from '#lib/auth/clerk.ts';
import { isRecord } from '#lib/api/json.ts';
import { isFreshEnough, savedCopyKey } from '#lib/api/readCachePolicy.ts';

const CACHE_NAME = 'bg-saved-reads-v1';
const SIGNED_OUT_SCOPE = 'guest';

export interface SavedCopy {
	readonly json: unknown;
	readonly savedAt: number;
}

function available(): boolean {
	return browser && typeof caches !== 'undefined';
}

function scope(): string {
	return browserClerk()?.user?.id ?? SIGNED_OUT_SCOPE;
}

export async function rememberRead(path: string, json: unknown): Promise<void> {
	if (!available()) return;
	try {
		const cache = await caches.open(CACHE_NAME);
		const saved: SavedCopy = { json, savedAt: Date.now() };
		await cache.put(
			savedCopyKey(scope(), path),
			new Response(JSON.stringify(saved), { headers: { 'Content-Type': 'application/json' } })
		);
	} catch {
		return;
	}
}

export async function recallRead(path: string): Promise<SavedCopy | null> {
	if (!available()) return null;
	try {
		const cache = await caches.open(CACHE_NAME);
		const response = await cache.match(savedCopyKey(scope(), path));
		if (!response) return null;
		const saved: unknown = await response.json();
		if (!isRecord(saved) || typeof saved.savedAt !== 'number') return null;
		if (!isFreshEnough(saved.savedAt, Date.now())) return null;
		return { json: saved.json, savedAt: saved.savedAt };
	} catch {
		return null;
	}
}

export async function forgetReads(): Promise<void> {
	if (!available()) return;
	try {
		await caches.delete(CACHE_NAME);
	} catch {
		return;
	}
}
