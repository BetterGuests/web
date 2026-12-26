import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextArrival, settleStay } from './stayArrival.ts';
import type { Stay } from './types.ts';

const cabin = { id: 'cabin', title: 'Cabin' } as Stay;

void test('a loaded stay settles as found', async () => {
	assert.deepEqual(await settleStay(Promise.resolve(cabin)), { kind: 'found', stay: cabin });
});

void test('a stay that does not exist settles as missing', async () => {
	assert.deepEqual(await settleStay(Promise.resolve(null)), { kind: 'missing' });
});

void test('a failed load settles instead of rejecting', async () => {
	const error = new Error('offline');
	assert.deepEqual(await settleStay(Promise.reject(error)), { kind: 'failed', error });
});

void test('a failed refresh keeps the stay already on screen', () => {
	const next = nextArrival(cabin, { kind: 'failed', error: new Error('offline') });
	assert.deepEqual(next, { kind: 'found', stay: cabin });
});

void test('an unchanged refresh keeps the same stay object', () => {
	const next = nextArrival(cabin, { kind: 'found', stay: { ...cabin } });
	assert.equal(next.kind === 'found' && next.stay, cabin);
});

void test('a changed refresh replaces the stay on screen', () => {
	const renamed = { ...cabin, title: 'Lake cabin' };
	const next = nextArrival(cabin, { kind: 'found', stay: renamed });
	assert.equal(next.kind === 'found' && next.stay, renamed);
});

void test('a stay removed since the last visit becomes missing', () => {
	assert.deepEqual(nextArrival(cabin, { kind: 'missing' }), { kind: 'missing' });
});
