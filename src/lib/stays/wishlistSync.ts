import {
	WISHLISTS_MAX,
	WISHLIST_STAYS_MAX,
	applyChange,
	placeWishlist,
	readBrowserCopy,
	readWishlistReply,
	readWishlistsReply,
	rewriteBrowserCopy,
	sameWishlist
} from './wishlistLists.ts';
import type {
	Wishlist,
	WishlistChange,
	WishlistRequest,
	WishlistStore,
	WishlistSyncDeps
} from '#lib/stays/types.ts';

export const WISHLISTS_STALE_MS = 60_000;

const ROOT = '/api/v1/wishlists';

interface Session {
	readonly account: string;
	confirmed: Wishlist[];
	synced: boolean;
	syncing: boolean;
	syncedAt: number | null;
	failure: unknown;
	pending: WishlistChange[];
	tail: Promise<void>;
	readonly deletedFromBrowser: Set<string>;
}

function newSession(account: string): Session {
	return {
		account,
		confirmed: [],
		synced: false,
		syncing: false,
		syncedAt: null,
		failure: null,
		pending: [],
		tail: Promise.resolve(),
		deletedFromBrowser: new Set()
	};
}

function listPath(listId: string): string {
	return `${ROOT}/${encodeURIComponent(listId)}`;
}

function stayPath(listId: string, stayId: string): string {
	return `${listPath(listId)}/listings/${encodeURIComponent(stayId)}`;
}

function savedStays(list: Wishlist, stayIds: readonly string[]) {
	return stayIds.map((stayId) => ({ listing_id: stayId, saved_at: list.savedAt?.[stayId] }));
}

export class WishlistSync {
	readonly #deps: WishlistSyncDeps;
	#account: string | null | undefined;
	#session: Session | null = null;

	constructor(deps: WishlistSyncDeps) {
		this.#deps = deps;
	}

	setAccount(account: string | null | undefined): void {
		if (account === this.#account) return;
		this.#account = account;
		this.#session = account ? newSession(account) : null;
		this.load();
	}

	load(): void {
		const session = this.#session;
		if (session && this.#isStale(session)) this.#queueSync(session);
		this.#publish();
	}

	async refresh(): Promise<void> {
		const session = this.#session;
		if (session && !session.syncing) this.#queueSync(session);
		this.#publish();
		await session?.tail;
	}

	async ready(): Promise<boolean> {
		const session = this.#session;
		if (!session) return false;
		this.load();
		if (!session.synced) await session.tail;
		return this.#isCurrent(session) && session.synced;
	}

	async settled(): Promise<void> {
		let tail: Promise<void> | undefined;
		while (this.#session && this.#session.tail !== tail) {
			tail = this.#session.tail;
			await tail;
		}
	}

	failure(): unknown {
		return this.#session?.failure ?? null;
	}

	change(change: WishlistChange): void {
		const session = this.#session;
		if (!session) return;
		session.pending = [...session.pending, change];
		session.tail = session.tail.then(() => this.#run(session, change));
		this.#publish();
	}

	view(): WishlistStore {
		const browser = this.#account === undefined ? [] : this.#browserLists();
		const session = this.#session;
		if (!session) {
			return {
				items: browser,
				loaded: this.#account === null,
				synced: false,
				failure: null
			};
		}
		const onAccount = new Set(session.confirmed.map((list) => list.id));
		const base = [...browser.filter((list) => !onAccount.has(list.id)), ...session.confirmed];
		return {
			items: session.pending.reduce(applyChange, base),
			loaded: session.synced || (session.failure !== null && base.length > 0),
			synced: session.synced,
			failure: session.failure
		};
	}

	#publish(): void {
		this.#deps.publish(this.view());
	}

	#isCurrent(session: Session): boolean {
		return session === this.#session;
	}

	#isStale(session: Session): boolean {
		if (session.syncing) return false;
		return session.syncedAt === null || this.#deps.now() - session.syncedAt >= WISHLISTS_STALE_MS;
	}

	#browserLists(): Wishlist[] {
		try {
			return readBrowserCopy(this.#deps.readCopy());
		} catch {
			return [];
		}
	}

	#rewriteBrowser(rewrite: (lists: Wishlist[]) => Wishlist[]): void {
		try {
			const raw = this.#deps.readCopy();
			const next = rewriteBrowserCopy(raw, rewrite);
			if (next !== raw) this.#deps.writeCopy(next);
		} catch {
			return;
		}
	}

	#forgetUploaded(uploaded: readonly Wishlist[]): void {
		this.#rewriteBrowser((lists) =>
			lists.filter((list) => !uploaded.some((sent) => sameWishlist(sent, list)))
		);
	}

	async #send(session: Session, path: string, request?: WishlistRequest): Promise<unknown> {
		if (!this.#isCurrent(session)) throw new Error('The signed in account changed.');
		return this.#deps.send(path, request);
	}

	#queueSync(session: Session): void {
		session.syncing = true;
		session.tail = session.tail.then(() => this.#sync(session));
	}

	async #sync(session: Session): Promise<void> {
		if (!this.#isCurrent(session)) return;
		try {
			session.confirmed = readWishlistsReply(await this.#send(session, ROOT));
			session.synced = true;
			session.failure = null;
		} catch (failure) {
			session.syncing = false;
			session.syncedAt = null;
			if (!session.synced) session.failure = failure;
			if (this.#isCurrent(session)) this.#publish();
			return;
		}
		if (this.#isCurrent(session)) this.#publish();
		await this.#carryOver(session);
		session.syncing = false;
		session.syncedAt = this.#deps.now();
		if (this.#isCurrent(session)) this.#publish();
	}

	async #carryOver(session: Session): Promise<void> {
		const browser = this.#browserLists();
		const onAccount = new Map(session.confirmed.map((list) => [list.id, list]));
		const room = Math.max(0, WISHLISTS_MAX - session.confirmed.length);
		const unsent = browser
			.filter((list) => !onAccount.has(list.id) && list.stayIds.length <= WISHLIST_STAYS_MAX)
			.slice(0, room);
		if (unsent.length > 0) await this.#import(session, unsent);
		for (const list of browser) {
			const existing = onAccount.get(list.id);
			if (existing) await this.#merge(session, list, existing);
		}
	}

	async #import(session: Session, lists: Wishlist[]): Promise<void> {
		const body = {
			wishlists: lists.map(({ id, name, stayIds }) => ({ id, name, listing_ids: stayIds }))
		};
		try {
			const reply = await this.#send(session, `${ROOT}/import`, { method: 'POST', body });
			session.confirmed = readWishlistsReply(reply);
			this.#forgetUploaded(lists);
		} catch {
			return;
		}
	}

	async #merge(session: Session, list: Wishlist, existing: Wishlist): Promise<void> {
		const missing = list.stayIds.filter((stayId) => !existing.stayIds.includes(stayId));
		try {
			if (missing.length > 0) {
				await this.#put(session, existing, savedStays(list, missing));
			}
			this.#forgetUploaded([list]);
		} catch {
			return;
		}
	}

	async #put(
		session: Session,
		list: Wishlist,
		stays: ReturnType<typeof savedStays>,
		index = 0
	): Promise<void> {
		const body = { name: list.name, created_at: list.createdAt, stays };
		const reply = await this.#send(session, listPath(list.id), { method: 'PUT', body });
		session.confirmed = placeWishlist(session.confirmed, readWishlistReply(reply), index);
	}

	async #run(session: Session, change: WishlistChange): Promise<void> {
		if (!this.#isCurrent(session)) return;
		try {
			await this.#perform(session, change);
		} catch (failure) {
			if (this.#isCurrent(session)) {
				this.#deps.report(failure);
				if (!session.syncing) this.#queueSync(session);
			}
		}
		session.pending = session.pending.filter((entry) => entry !== change);
		if (this.#isCurrent(session)) this.#publish();
	}

	async #perform(session: Session, change: WishlistChange): Promise<void> {
		if (change.kind === 'create') {
			await this.#put(session, change.list, []);
			return;
		}
		if (change.kind === 'restoreList') {
			if (session.deletedFromBrowser.delete(change.list.id)) {
				this.#rewriteBrowser((lists) => applyChange(lists, change));
			} else {
				await this.#put(
					session,
					change.list,
					savedStays(change.list, change.list.stayIds),
					change.index
				);
			}
			return;
		}
		if (change.kind === 'removeEverywhere') {
			if (session.confirmed.some((list) => list.stayIds.includes(change.stayId))) {
				await this.#send(session, `${ROOT}/listings/${encodeURIComponent(change.stayId)}`, {
					method: 'DELETE'
				});
			}
			this.#applyEverywhere(session, change);
			return;
		}
		const list = session.confirmed.find((entry) => entry.id === change.listId);
		if (!list) {
			const inBrowser = this.#browserLists().some((entry) => entry.id === change.listId);
			if (change.kind === 'delete' && inBrowser) session.deletedFromBrowser.add(change.listId);
			this.#rewriteBrowser((lists) => applyChange(lists, change));
			return;
		}
		switch (change.kind) {
			case 'rename': {
				const reply = await this.#send(session, listPath(list.id), {
					method: 'PATCH',
					body: { name: change.name }
				});
				session.confirmed = placeWishlist(session.confirmed, readWishlistReply(reply));
				this.#rewriteBrowser((lists) => applyChange(lists, change));
				return;
			}
			case 'add': {
				const reply = await this.#send(session, stayPath(list.id, change.stayId), {
					method: 'PUT'
				});
				session.confirmed = placeWishlist(session.confirmed, readWishlistReply(reply));
				return;
			}
			case 'restoreStay':
				await this.#put(session, list, [{ listing_id: change.stayId, saved_at: change.savedAt }]);
				return;
			case 'remove':
				await this.#send(session, stayPath(list.id, change.stayId), { method: 'DELETE' });
				this.#applyEverywhere(session, change);
				return;
			case 'delete':
				await this.#send(session, listPath(list.id), { method: 'DELETE' });
				this.#applyEverywhere(session, change);
				return;
		}
	}

	#applyEverywhere(session: Session, change: WishlistChange): void {
		session.confirmed = applyChange(session.confirmed, change);
		this.#rewriteBrowser((lists) => applyChange(lists, change));
	}
}
