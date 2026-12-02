import assert from 'node:assert/strict';
import test from 'node:test';
import { WISHLISTS_STALE_MS, WishlistSync } from './wishlistSync.ts';
import type { WishlistRequest, WishlistStore } from './types.ts';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const LAKE = id(1);
const HILL = id(2);
const CABIN = id(101);
const LOFT = id(102);
const BARN = id(103);

interface ServerStay {
	listing_id: string;
	saved_at: string;
}

interface ServerList {
	id: string;
	name: string;
	created_at: string;
	stays: ServerStay[];
}

interface Body {
	name: string;
	created_at?: string;
	stays: { listing_id: string; saved_at?: string }[];
	wishlists: { id: string; name: string; listing_ids: string[] }[];
}

class Refusal extends Error {
	readonly status: number;

	constructor(status: number) {
		super('refused');
		this.status = status;
	}
}

class FakeServer {
	lists: ServerList[] = [];
	receipts = new Set<string>();
	calls: string[] = [];
	failing: (call: string) => boolean = () => false;
	losingReply: (call: string) => boolean = () => false;
	clock = 0;

	stamp(): string {
		this.clock += 1;
		return new Date(Date.UTC(2026, 0, 1, 0, 0, this.clock)).toISOString();
	}

	add(listId: string, name: string, stayIds: string[] = []): ServerList {
		const list = {
			id: listId,
			name,
			created_at: this.stamp(),
			stays: stayIds.map((listing_id) => ({ listing_id, saved_at: this.stamp() }))
		};
		this.lists.unshift(list);
		return list;
	}

	stays(listId: string): string[] {
		return this.lists.find((list) => list.id === listId)?.stays.map((s) => s.listing_id) ?? [];
	}

	send = async (path: string, request: WishlistRequest = {}): Promise<unknown> => {
		await Promise.resolve();
		const method = request.method ?? 'GET';
		const call = `${method} ${path.replace('/api/v1/wishlists', '') || '/'}`;
		this.calls.push(call);
		if (this.failing(call)) throw new Refusal(0);
		const reply = this.handle(method, path.split('/').slice(4), request.body as Body);
		if (this.losingReply(call)) throw new Refusal(0);
		return structuredClone(reply);
	};

	handle(method: string, parts: string[], body: Body): unknown {
		const [first, second, third] = parts;
		if (!first) return { wishlists: this.lists };
		if (first === 'import') {
			for (const upload of [...body.wishlists].reverse()) {
				if (this.receipts.has(upload.id)) continue;
				this.receipts.add(upload.id);
				this.add(upload.id, upload.name, upload.listing_ids);
			}
			return { wishlists: this.lists };
		}
		if (first === 'listings') {
			for (const list of this.lists) {
				list.stays = list.stays.filter((stay) => stay.listing_id !== second);
			}
			return null;
		}
		let list = this.lists.find((entry) => entry.id === first);
		if (second === 'listings' && third) {
			if (!list) throw new Refusal(404);
			if (method === 'DELETE') {
				list.stays = list.stays.filter((stay) => stay.listing_id !== third);
				return null;
			}
			if (!list.stays.some((stay) => stay.listing_id === third)) {
				list.stays.push({ listing_id: third, saved_at: this.stamp() });
			}
			return { wishlist: list };
		}
		if (method === 'DELETE') {
			this.lists = this.lists.filter((entry) => entry.id !== first);
			return null;
		}
		if (method === 'PUT') {
			list ??= this.add(first, body.name);
			list.created_at = body.created_at ?? list.created_at;
			for (const stay of body.stays) {
				if (list.stays.some((entry) => entry.listing_id === stay.listing_id)) continue;
				list.stays.push({
					listing_id: stay.listing_id,
					saved_at: stay.saved_at ?? this.stamp()
				});
			}
			list.stays.sort((a, b) => a.saved_at.localeCompare(b.saved_at));
			this.lists.sort((a, b) => b.created_at.localeCompare(a.created_at));
		}
		if (!list) throw new Refusal(404);
		list.name = body.name;
		return { wishlist: list };
	}
}

function harness(copy: unknown = null, server = new FakeServer()) {
	const world = {
		server,
		copy: copy === null ? null : typeof copy === 'string' ? copy : JSON.stringify(copy),
		state: { items: [], loaded: false, synced: false, failure: null } as WishlistStore,
		reported: [] as unknown[],
		time: 0,
		sync: undefined as unknown as WishlistSync,
		names: () => world.state.items.map((list) => list.name),
		stays: (listId: string) => world.state.items.find((list) => list.id === listId)?.stayIds,
		kept: () => JSON.parse(world.copy ?? '[]') as unknown[]
	};
	world.sync = new WishlistSync({
		send: server.send,
		readCopy: () => world.copy,
		writeCopy: (value) => {
			world.copy = value;
		},
		publish: (state) => {
			world.state = state;
		},
		report: (failure) => {
			world.reported.push(failure);
		},
		now: () => world.time
	});
	return world;
}

async function signedIn(copy: unknown = null, server = new FakeServer()) {
	const world = harness(copy, server);
	world.sync.setAccount('one');
	await world.sync.settled();
	return world;
}

const saved = [
	{ id: LAKE, name: 'Lake', stayIds: [CABIN, LOFT] },
	{ id: HILL, name: 'Hill', stayIds: [] }
];

void test('signed out shows the browser copy and sends nothing', () => {
	const world = harness(saved);
	world.sync.setAccount(null);
	world.sync.change({ kind: 'delete', listId: LAKE });
	assert.deepEqual(world.names(), ['Lake', 'Hill']);
	assert.equal(world.state.loaded, true);
	assert.deepEqual(world.server.calls, []);
	assert.deepEqual(world.kept(), saved);
});

void test('nothing is shown as read while the sign in is unknown', () => {
	const world = harness(saved);
	world.sync.setAccount(undefined);
	world.sync.load();
	assert.equal(world.state.loaded, false);
	assert.deepEqual(world.state.items, []);
});

void test('signing in moves the browser lists to the account in order', async () => {
	const server = new FakeServer();
	server.add(id(3), 'Phone');
	const world = await signedIn(saved, server);
	assert.deepEqual(world.names(), ['Lake', 'Hill', 'Phone']);
	assert.deepEqual(server.stays(LAKE), [CABIN, LOFT]);
	assert.equal(world.copy, null);
});

void test('a failed upload keeps the browser copy and a later load retries', async () => {
	const server = new FakeServer();
	server.failing = (call) => call === 'POST /import';
	const world = await signedIn(saved, server);
	assert.deepEqual(world.kept(), saved);
	assert.deepEqual(world.names(), ['Lake', 'Hill']);
	server.failing = () => false;
	world.time += WISHLISTS_STALE_MS;
	world.sync.load();
	await world.sync.settled();
	assert.equal(world.copy, null);
	assert.deepEqual(server.stays(LAKE), [CABIN, LOFT]);
});

void test('a failed first read still shows the browser copy and can be retried', async () => {
	const server = new FakeServer();
	server.failing = () => true;
	const world = await signedIn(saved, server);
	assert.deepEqual(world.names(), ['Lake', 'Hill']);
	assert.equal(world.state.loaded, true);
	assert.equal(world.state.synced, false);
	assert.ok(world.state.failure);
	assert.deepEqual(world.kept(), saved);
	server.failing = () => false;
	await world.sync.refresh();
	assert.equal(world.state.failure, null);
	assert.equal(world.copy, null);
});

void test('a failed first read with no browser copy is not shown as empty', async () => {
	const server = new FakeServer();
	server.failing = () => true;
	const world = await signedIn(null, server);
	assert.equal(world.state.loaded, false);
	assert.ok(world.state.failure);
	assert.equal(await world.sync.ready(), false);
});

void test('a reply that is not a wishlist list never clears the browser copy', async () => {
	const world = harness(saved);
	world.server.handle = () => null;
	world.sync.setAccount('one');
	await world.sync.settled();
	assert.deepEqual(world.kept(), saved);
	assert.equal(world.state.synced, false);
});

void test('an upload whose reply was lost is not repeated or brought back', async () => {
	const server = new FakeServer();
	server.losingReply = (call) => call === 'POST /import';
	const world = await signedIn(saved, server);
	assert.deepEqual(world.kept(), saved);
	server.losingReply = () => false;
	server.lists = server.lists.filter((list) => list.id !== HILL);
	world.time += WISHLISTS_STALE_MS;
	world.sync.load();
	await world.sync.settled();
	assert.equal(world.copy, null);
	assert.deepEqual(world.names(), ['Lake']);
});

void test('stays saved only in the browser are added to a list already on the account', async () => {
	const server = new FakeServer();
	server.add(LAKE, 'Lake renamed', [BARN]);
	const world = await signedIn([saved[0]], server);
	assert.deepEqual(server.stays(LAKE), [BARN, CABIN, LOFT]);
	assert.deepEqual(world.names(), ['Lake renamed']);
	assert.equal(world.copy, null);
});

void test('lists beyond the account limit stay in the browser', async () => {
	const server = new FakeServer();
	for (let n = 0; n < 99; n += 1) server.add(id(500 + n), `Server ${String(n)}`);
	const world = await signedIn(saved, server);
	assert.deepEqual(world.kept(), [saved[1]]);
	assert.equal(world.state.items.length, 101);
});

void test('a list the browser copy cannot describe is left where it is', async () => {
	const odd = { id: 'old', name: 'Old', stayIds: [] };
	const world = await signedIn([odd, { ...saved[0], stayIds: [CABIN, 'sample'] }]);
	assert.deepEqual(world.server.stays(LAKE), [CABIN]);
	assert.deepEqual(world.kept(), [odd]);
});

void test('an unreadable browser copy is never overwritten', async () => {
	const world = await signedIn('{not json');
	world.sync.change({ kind: 'removeEverywhere', stayId: CABIN });
	await world.sync.settled();
	assert.equal(world.copy, '{not json');
});

void test('a browser list edited while it cannot upload is edited in the browser', async () => {
	const server = new FakeServer();
	server.failing = (call) => call === 'POST /import';
	const world = await signedIn(saved, server);
	world.sync.change({ kind: 'add', listId: HILL, stayId: BARN });
	world.sync.change({ kind: 'rename', listId: LAKE, name: 'Water' });
	await world.sync.settled();
	assert.deepEqual(world.kept(), [
		{ id: LAKE, name: 'Water', stayIds: [CABIN, LOFT] },
		{ id: HILL, name: 'Hill', stayIds: [BARN] }
	]);
	assert.deepEqual(world.reported, []);
});

void test('a browser list deleted and restored comes back to the browser', async () => {
	const server = new FakeServer();
	server.failing = (call) => call === 'POST /import';
	const world = await signedIn(saved, server);
	const [lake] = world.state.items;
	assert.ok(lake);
	world.sync.change({ kind: 'delete', listId: LAKE });
	world.sync.change({ kind: 'restoreList', list: lake, index: 0 });
	await world.sync.settled();
	assert.deepEqual(world.kept(), saved);
});

void test('a new list and its stay show at once and are saved in order', async () => {
	const world = await signedIn();
	world.sync.change({ kind: 'create', list: { id: LAKE, name: 'Lake', stayIds: [] } });
	world.sync.change({ kind: 'add', listId: LAKE, stayId: CABIN });
	assert.deepEqual(world.stays(LAKE), [CABIN]);
	await world.sync.settled();
	assert.deepEqual(world.server.calls.slice(1), [`PUT /${LAKE}`, `PUT /${LAKE}/listings/${CABIN}`]);
	assert.deepEqual(world.stays(LAKE), [CABIN]);
});

void test('a refused change is taken back and reported', async () => {
	const server = new FakeServer();
	server.add(LAKE, 'Lake');
	const world = await signedIn(null, server);
	server.failing = (call) => call.startsWith('PUT');
	world.sync.change({ kind: 'add', listId: LAKE, stayId: CABIN });
	assert.deepEqual(world.stays(LAKE), [CABIN]);
	await world.sync.settled();
	assert.deepEqual(world.stays(LAKE), []);
	assert.equal(world.reported.length, 1);
});

void test('a stay for a list that could not be created is dropped quietly', async () => {
	const world = await signedIn();
	world.server.failing = (call) => call.startsWith('PUT');
	world.sync.change({ kind: 'create', list: { id: LAKE, name: 'Lake', stayIds: [] } });
	world.sync.change({ kind: 'add', listId: LAKE, stayId: CABIN });
	await world.sync.settled();
	assert.deepEqual(world.state.items, []);
	assert.equal(world.reported.length, 1);
});

void test('undoing a removal restores the old place', async () => {
	const server = new FakeServer();
	server.add(LAKE, 'Lake', [CABIN, LOFT]);
	const world = await signedIn(null, server);
	const savedAt = world.state.items[0]?.savedAt?.[CABIN];
	world.sync.change({ kind: 'removeEverywhere', stayId: CABIN });
	world.sync.change({ kind: 'restoreStay', listId: LAKE, stayId: CABIN, index: 0, savedAt });
	assert.deepEqual(world.stays(LAKE), [CABIN, LOFT]);
	await world.sync.settled();
	assert.deepEqual(server.stays(LAKE), [CABIN, LOFT]);
	assert.deepEqual(world.stays(LAKE), [CABIN, LOFT]);
});

void test('undoing a deletion restores the list, its stays and its place', async () => {
	const server = new FakeServer();
	server.add(LAKE, 'Lake', [CABIN, LOFT]);
	server.add(HILL, 'Hill');
	const world = await signedIn(null, server);
	const lake = world.state.items[1];
	assert.ok(lake);
	world.sync.change({ kind: 'delete', listId: LAKE });
	await world.sync.settled();
	assert.deepEqual(world.names(), ['Hill']);
	world.sync.change({ kind: 'restoreList', list: lake, index: 1 });
	await world.sync.settled();
	assert.deepEqual(world.names(), ['Hill', 'Lake']);
	assert.deepEqual(server.stays(LAKE), [CABIN, LOFT]);
});

void test('signing out hides the account lists', async () => {
	const server = new FakeServer();
	server.add(LAKE, 'Lake');
	const world = await signedIn(null, server);
	world.sync.setAccount(null);
	assert.deepEqual(world.state.items, []);
});

void test('changes waiting for one account are never sent as another', async () => {
	const server = new FakeServer();
	server.add(LAKE, 'Lake');
	const world = await signedIn(null, server);
	world.sync.change({ kind: 'rename', listId: LAKE, name: 'Water' });
	world.sync.change({ kind: 'delete', listId: LAKE });
	world.sync.setAccount('two');
	await world.sync.settled();
	assert.deepEqual(server.calls, ['GET /', 'GET /']);
});

void test('the account is read again only once its copy is old', async () => {
	const world = await signedIn();
	world.sync.load();
	await world.sync.settled();
	assert.equal(world.server.calls.length, 1);
	world.time += WISHLISTS_STALE_MS;
	world.sync.load();
	await world.sync.settled();
	assert.equal(world.server.calls.length, 2);
});
