import { untrack } from 'svelte';
import type { Wishlist, WishlistStore } from '#lib/stays/types.ts';

const STORAGE_KEY = 'bg.wishlists.v1';
export const WISHLIST_NAME_MAX = 50;

function readStored(): Wishlist[] {
	try {
		return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as Wishlist[];
	} catch {
		return [];
	}
}

export const wishlists: WishlistStore = $state({
	items: [],
	loaded: false
});

function persist(): void {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlists.items));
	} catch {
		return;
	}
}

export function loadWishlists(): void {
	untrack(() => {
		if (wishlists.loaded || typeof localStorage === 'undefined') return;
		wishlists.items = readStored();
		wishlists.loaded = true;
	});
}

export function isSaved(stayId: string): boolean {
	return wishlists.items.some((list) => list.stayIds.includes(stayId));
}

export function isInWishlist(listId: string, stayId: string): boolean {
	return !!wishlists.items.find((list) => list.id === listId)?.stayIds.includes(stayId);
}

export function cleanWishlistName(name: string): string {
	return name.trim().replace(/\s+/g, ' ').slice(0, WISHLIST_NAME_MAX);
}

export function createWishlist(name: string): Wishlist | null {
	const clean = cleanWishlistName(name);
	if (!clean) return null;
	const list: Wishlist = { id: crypto.randomUUID(), name: clean, stayIds: [] };
	wishlists.items = [list, ...wishlists.items];
	persist();
	return wishlists.items[0] ?? null;
}

export function addToWishlist(listId: string, stayId: string): void {
	wishlists.items = wishlists.items.map((list) =>
		list.id === listId && !list.stayIds.includes(stayId)
			? { ...list, stayIds: [...list.stayIds, stayId] }
			: list
	);
	persist();
}

export function removeFromWishlist(listId: string, stayId: string): () => void {
	const index = wishlists.items.find((list) => list.id === listId)?.stayIds.indexOf(stayId) ?? -1;
	wishlists.items = wishlists.items.map((list) =>
		list.id === listId ? { ...list, stayIds: list.stayIds.filter((id) => id !== stayId) } : list
	);
	persist();
	return () => {
		if (index >= 0) restoreStay(listId, stayId, index);
	};
}

export function removeFromAllWishlists(stayId: string): () => void {
	const spots = wishlists.items
		.map((list) => ({ listId: list.id, index: list.stayIds.indexOf(stayId) }))
		.filter((spot) => spot.index >= 0);
	wishlists.items = wishlists.items.map((list) => ({
		...list,
		stayIds: list.stayIds.filter((id) => id !== stayId)
	}));
	persist();
	return () => {
		for (const spot of spots) restoreStay(spot.listId, stayId, spot.index);
	};
}

export function renameWishlist(listId: string, name: string): boolean {
	const clean = cleanWishlistName(name);
	if (!clean) return false;
	wishlists.items = wishlists.items.map((list) =>
		list.id === listId ? { ...list, name: clean } : list
	);
	persist();
	return true;
}

export function deleteWishlist(listId: string): () => void {
	const index = wishlists.items.findIndex((list) => list.id === listId);
	const list = wishlists.items[index];
	wishlists.items = wishlists.items.filter((entry) => entry.id !== listId);
	persist();
	return () => {
		if (list) restoreWishlist(list, index);
	};
}

export function restoreWishlist(list: Wishlist, index: number): void {
	if (wishlists.items.some((entry) => entry.id === list.id)) return;
	const items = [...wishlists.items];
	items.splice(Math.min(index, items.length), 0, list);
	wishlists.items = items;
	persist();
}

export function restoreStay(listId: string, stayId: string, index: number): void {
	wishlists.items = wishlists.items.map((list) => {
		if (list.id !== listId || list.stayIds.includes(stayId)) return list;
		const stayIds = [...list.stayIds];
		stayIds.splice(Math.min(index, stayIds.length), 0, stayId);
		return { ...list, stayIds };
	});
	persist();
}
