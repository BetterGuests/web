import { untrack } from 'svelte';
import { api } from '#lib/api/api.ts';
import { readString } from '#lib/api/json.ts';
import { cleanWishlistName } from '#lib/stays/wishlistLists.ts';
import { WishlistSync } from '#lib/stays/wishlistSync.ts';
import type { Wishlist, WishlistStore } from '#lib/stays/types.ts';
import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

export { WISHLIST_NAME_MAX, cleanWishlistName } from '#lib/stays/wishlistLists.ts';

const STORAGE_KEY = 'bg.wishlists.v1';

const REFUSALS: Readonly<Record<string, string>> = {
	wishlist_limit: 'You can keep up to 100 wishlists.',
	wishlist_full: 'A wishlist can hold up to 500 stays.',
	wishlist_not_found: 'That wishlist was deleted.',
	listing_not_found: 'That stay can no longer be saved.'
};

export const wishlists: WishlistStore = $state({
	items: [],
	loaded: false,
	synced: false,
	failure: null
});

function reportFailure(failure: unknown): void {
	const refusal = REFUSALS[readString(failure, 'code')];
	showToast(refusal ?? toastMessage(failure));
}

const sync = new WishlistSync({
	send: (path, request) => api(path, request),
	readCopy: () => localStorage.getItem(STORAGE_KEY),
	writeCopy: (value) => {
		if (value === null) localStorage.removeItem(STORAGE_KEY);
		else localStorage.setItem(STORAGE_KEY, value);
	},
	publish: (state) => {
		Object.assign(wishlists, state);
	},
	report: reportFailure,
	now: () => Date.now()
});

export function setWishlistAccount(account: string | null | undefined): void {
	untrack(() => {
		sync.setAccount(account);
	});
}

export function loadWishlists(): void {
	untrack(() => {
		sync.load();
	});
}

export function refreshWishlists(): Promise<void> {
	return untrack(() => sync.refresh());
}

export async function wishlistsReady(account: string | null | undefined): Promise<boolean> {
	setWishlistAccount(account);
	const ready = await sync.ready();
	if (!ready && sync.failure()) reportFailure(sync.failure());
	return ready;
}

export function isSaved(stayId: string): boolean {
	return wishlists.items.some((list) => list.stayIds.includes(stayId));
}

export function isInWishlist(listId: string, stayId: string): boolean {
	return !!wishlists.items.find((list) => list.id === listId)?.stayIds.includes(stayId);
}

export function createWishlist(name: string): Wishlist | null {
	const clean = cleanWishlistName(name);
	if (!clean) return null;
	const list: Wishlist = { id: crypto.randomUUID(), name: clean, stayIds: [] };
	sync.change({ kind: 'create', list });
	return list;
}

export function addToWishlist(listId: string, stayId: string): void {
	sync.change({ kind: 'add', listId, stayId });
}

function stayRestorer(list: Wishlist, stayId: string): () => void {
	const index = list.stayIds.indexOf(stayId);
	const savedAt = list.savedAt?.[stayId];
	const listId = list.id;
	return () => {
		sync.change({ kind: 'restoreStay', listId, stayId, index, savedAt });
	};
}

export function removeFromWishlist(listId: string, stayId: string): () => void {
	const list = wishlists.items.find((entry) => entry.id === listId);
	const restore = list?.stayIds.includes(stayId)
		? stayRestorer($state.snapshot(list), stayId)
		: undefined;
	sync.change({ kind: 'remove', listId, stayId });
	return () => restore?.();
}

export function removeFromAllWishlists(stayId: string): () => void {
	const restorers = wishlists.items
		.filter((list) => list.stayIds.includes(stayId))
		.map((list) => stayRestorer($state.snapshot(list), stayId));
	sync.change({ kind: 'removeEverywhere', stayId });
	return () => {
		for (const restore of restorers) restore();
	};
}

export function renameWishlist(listId: string, name: string): boolean {
	const clean = cleanWishlistName(name);
	if (!clean) return false;
	sync.change({ kind: 'rename', listId, name: clean });
	return true;
}

export function deleteWishlist(listId: string): () => void {
	const index = wishlists.items.findIndex((list) => list.id === listId);
	const found = wishlists.items[index];
	if (!found) return () => undefined;
	const list = $state.snapshot(found);
	sync.change({ kind: 'delete', listId });
	return () => {
		sync.change({ kind: 'restoreList', list, index });
	};
}
