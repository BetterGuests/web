import { isRecord, readArray, readField, readString } from '#lib/api/json.ts';
import type { Wishlist, WishlistChange } from '#lib/stays/types.ts';

export const WISHLIST_NAME_MAX = 50;
export const WISHLISTS_MAX = 100;
export const WISHLIST_STAYS_MAX = 500;

const FALLBACK_NAME = 'Wishlist';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CONTROL_CHARACTERS = /(?!\s)\p{Cc}/gu;

function isUuid(value: unknown): value is string {
	return typeof value === 'string' && UUID.test(value);
}

export function cleanWishlistName(name: string): string {
	return name
		.replace(CONTROL_CHARACTERS, '')
		.trim()
		.replace(/\s+/g, ' ')
		.slice(0, WISHLIST_NAME_MAX)
		.trim();
}

function parseServerWishlist(value: unknown): Wishlist {
	const stays = readArray(value, 'stays');
	return {
		id: readString(value, 'id'),
		name: readString(value, 'name'),
		createdAt: readString(value, 'created_at'),
		stayIds: stays.map((stay) => readString(stay, 'listing_id')),
		savedAt: Object.fromEntries(
			stays.map((stay) => [readString(stay, 'listing_id'), readString(stay, 'saved_at')])
		)
	};
}

export function readWishlistReply(reply: unknown): Wishlist {
	const wishlist = readField(reply, 'wishlist');
	if (!isRecord(wishlist)) throw new TypeError('The wishlist reply was not understood.');
	return parseServerWishlist(wishlist);
}

export function readWishlistsReply(reply: unknown): Wishlist[] {
	if (!Array.isArray(readField(reply, 'wishlists'))) {
		throw new TypeError('The wishlists reply was not understood.');
	}
	return readArray(reply, 'wishlists').map(parseServerWishlist);
}

function copiedEntries(raw: string | null): unknown[] | null {
	try {
		const parsed: unknown = JSON.parse(raw ?? '[]');
		return Array.isArray(parsed) ? (parsed as unknown[]) : null;
	} catch {
		return null;
	}
}

function isCopiedWishlist(entry: unknown): boolean {
	return isUuid(readField(entry, 'id')) && Array.isArray(readField(entry, 'stayIds'));
}

function wishlistsIn(entries: readonly unknown[]): Wishlist[] {
	const found = new Map<string, Wishlist>();
	for (const entry of entries.filter(isCopiedWishlist)) {
		const id = readString(entry, 'id').toLowerCase();
		const earlier = found.get(id);
		const stayIds = readArray(entry, 'stayIds')
			.filter(isUuid)
			.map((stayId) => stayId.toLowerCase());
		found.set(id, {
			id,
			name: earlier?.name ?? (cleanWishlistName(readString(entry, 'name')) || FALLBACK_NAME),
			stayIds: [...new Set([...(earlier?.stayIds ?? []), ...stayIds])]
		});
	}
	return [...found.values()];
}

export function readBrowserCopy(raw: string | null): Wishlist[] {
	return wishlistsIn(copiedEntries(raw) ?? []);
}

export function rewriteBrowserCopy(
	raw: string | null,
	rewrite: (lists: Wishlist[]) => Wishlist[]
): string | null {
	const entries = copiedEntries(raw);
	if (!entries) return raw;
	const unrecognised = entries.filter((entry) => !isCopiedWishlist(entry));
	const kept = rewrite(wishlistsIn(entries)).map(({ id, name, stayIds }) => ({
		id,
		name,
		stayIds
	}));
	const next = [...kept, ...unrecognised];
	return next.length > 0 ? JSON.stringify(next) : null;
}

export function sameWishlist(left: Wishlist, right: Wishlist): boolean {
	return (
		left.id === right.id && left.name === right.name && left.stayIds.join() === right.stayIds.join()
	);
}

function inserted<T>(items: readonly T[], index: number, item: T): T[] {
	const next = [...items];
	next.splice(Math.max(0, Math.min(index, next.length)), 0, item);
	return next;
}

export function placeWishlist(lists: Wishlist[], list: Wishlist, index = 0): Wishlist[] {
	if (!lists.some((entry) => entry.id === list.id)) return inserted(lists, index, list);
	return lists.map((entry) => (entry.id === list.id ? list : entry));
}

function changeOne(
	lists: Wishlist[],
	listId: string,
	change: (list: Wishlist) => Wishlist
): Wishlist[] {
	return lists.map((list) => (list.id === listId ? change(list) : list));
}

function withoutStay(list: Wishlist, stayId: string): Wishlist {
	return { ...list, stayIds: list.stayIds.filter((id) => id !== stayId) };
}

function withStay(list: Wishlist, stayId: string, index: number, savedAt?: string): Wishlist {
	if (list.stayIds.includes(stayId)) return list;
	return {
		...list,
		stayIds: inserted(list.stayIds, index, stayId),
		...(savedAt ? { savedAt: { ...list.savedAt, [stayId]: savedAt } } : {})
	};
}

export function applyChange(lists: Wishlist[], change: WishlistChange): Wishlist[] {
	switch (change.kind) {
		case 'create':
			return lists.some((list) => list.id === change.list.id) ? lists : [change.list, ...lists];
		case 'restoreList':
			return lists.some((list) => list.id === change.list.id)
				? lists
				: inserted(lists, change.index, change.list);
		case 'rename':
			return changeOne(lists, change.listId, (list) => ({ ...list, name: change.name }));
		case 'delete':
			return lists.filter((list) => list.id !== change.listId);
		case 'add':
			return changeOne(lists, change.listId, (list) =>
				withStay(list, change.stayId, list.stayIds.length)
			);
		case 'remove':
			return changeOne(lists, change.listId, (list) => withoutStay(list, change.stayId));
		case 'restoreStay':
			return changeOne(lists, change.listId, (list) =>
				withStay(list, change.stayId, change.index, change.savedAt)
			);
		case 'removeEverywhere':
			return lists.map((list) => withoutStay(list, change.stayId));
	}
}
