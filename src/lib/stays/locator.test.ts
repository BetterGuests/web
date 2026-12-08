import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Locator, type GeoApi, type PermissionsApi, type PositionLike } from './locator.ts';

const position = (lat: number, accuracy: number, timestamp: number): PositionLike => ({
	coords: { latitude: lat, longitude: -97.74, accuracy },
	timestamp
});

type Reply = { ok: PositionLike } | { code: number };

function fakeGeo(replies: Reply[]) {
	const calls: PositionOptions[] = [];
	const watching = { id: 0, active: false, push: (_p: PositionLike): void => undefined };
	let failWatch = (_code: number): void => undefined;
	const geo: GeoApi = {
		getCurrentPosition: (ok, fail, options) => {
			calls.push(options ?? {});
			const reply = replies.shift();
			if (reply && 'ok' in reply) ok(reply.ok);
			else fail({ code: reply?.code ?? 2 });
		},
		watchPosition: (ok, fail) => {
			watching.id += 1;
			watching.active = true;
			watching.push = ok;
			failWatch = (code) => {
				fail({ code });
			};
			return watching.id;
		},
		clearWatch: () => {
			watching.active = false;
		}
	};
	return {
		geo,
		calls,
		watching,
		failWatch: (code: number) => {
			failWatch(code);
		}
	};
}

const allowed: PermissionsApi = { query: () => Promise.resolve({ state: 'prompt' }) };
const blocked: PermissionsApi = { query: () => Promise.resolve({ state: 'denied' }) };

void test('a browser without geolocation reports unavailable', async () => {
	const locator = new Locator(undefined, undefined, () => undefined);
	assert.equal(await locator.locate(), null);
	assert.equal(locator.status, 'unavailable');
});

void test('a blocked permission fails at once without asking the browser', async () => {
	const { geo, calls } = fakeGeo([]);
	const locator = new Locator(geo, blocked, () => undefined);
	assert.equal(await locator.locate(), null);
	assert.equal(locator.status, 'denied');
	assert.equal(calls.length, 0);
});

void test('a quick coarse read lands first, then a watch refines it', async () => {
	const { geo, calls, watching } = fakeGeo([{ ok: position(30.1, 900, 1000) }]);
	const locator = new Locator(
		geo,
		allowed,
		() => undefined,
		() => 1000
	);
	const found = await locator.locate();
	assert.equal(found?.accuracy, 900);
	assert.equal(locator.status, 'located');
	assert.equal(calls[0]?.enableHighAccuracy, false);
	assert.equal(watching.active, true);
	watching.push(position(30.1005, 12, 2000));
	assert.equal(locator.fix?.accuracy, 12);
});

void test('a timed out coarse read retries sharper before giving up', async () => {
	const { geo, calls } = fakeGeo([{ code: 3 }, { ok: position(30.1, 25, 1000) }]);
	const locator = new Locator(
		geo,
		allowed,
		() => undefined,
		() => 1000
	);
	assert.equal((await locator.locate())?.accuracy, 25);
	assert.equal(calls.length, 2);
	assert.equal(calls[1]?.enableHighAccuracy, true);
});

void test('a denied read does not retry', async () => {
	const { geo, calls } = fakeGeo([{ code: 1 }, { ok: position(30.1, 25, 1000) }]);
	const locator = new Locator(geo, allowed, () => undefined);
	assert.equal(await locator.locate(), null);
	assert.equal(locator.status, 'denied');
	assert.equal(calls.length, 1);
});

void test('two failed reads end as the last failure', async () => {
	const { geo } = fakeGeo([{ code: 2 }, { code: 3 }]);
	const locator = new Locator(geo, allowed, () => undefined);
	assert.equal(await locator.locate(), null);
	assert.equal(locator.status, 'timeout');
});

void test('a second tap while locating shares the first request', async () => {
	const { geo, calls } = fakeGeo([{ ok: position(30.1, 50, 1000) }]);
	const locator = new Locator(
		geo,
		allowed,
		() => undefined,
		() => 1000
	);
	const [a, b] = await Promise.all([locator.locate(), locator.locate()]);
	assert.equal(a, b);
	assert.equal(calls.length, 1);
});

void test('a recent fix answers at once without asking again', async () => {
	const { geo, calls } = fakeGeo([{ ok: position(30.1, 50, 1000) }]);
	let clock = 1000;
	const locator = new Locator(
		geo,
		allowed,
		() => undefined,
		() => clock
	);
	await locator.locate();
	clock = 11_000;
	assert.equal((await locator.locate())?.accuracy, 50);
	assert.equal(calls.length, 1);
});

void test('pausing stops the watch and resuming restarts it', async () => {
	const { geo, watching } = fakeGeo([{ ok: position(30.1, 50, 1000) }]);
	const locator = new Locator(
		geo,
		allowed,
		() => undefined,
		() => 1000
	);
	await locator.locate();
	locator.pause();
	assert.equal(watching.active, false);
	locator.resume();
	assert.equal(watching.active, true);
	locator.destroy();
	locator.resume();
	assert.equal(watching.active, false);
});

void test('losing permission mid watch clears the fix and reports denied', async () => {
	const { geo, failWatch } = fakeGeo([{ ok: position(30.1, 50, 1000) }]);
	const locator = new Locator(
		geo,
		allowed,
		() => undefined,
		() => 1000
	);
	await locator.locate();
	failWatch(3);
	assert.equal(locator.status, 'located');
	failWatch(1);
	assert.equal(locator.status, 'denied');
	assert.equal(locator.fix, null);
});
