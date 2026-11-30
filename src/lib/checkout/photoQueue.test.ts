import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CashbackBundle, TaskStatus } from '../cashback/types.ts';
import {
	isBundleOnTrack,
	isOnTrackApproved,
	onTrackAmount,
	photoQueue,
	photosSent
} from './photoQueue.ts';

const bundle = (key: string, ...statuses: TaskStatus[]): CashbackBundle => ({
	key,
	label: key,
	amount: 20,
	status: 'todo',
	tasks: statuses.map((status, i) => ({ key: `${key}-${i}`, label: '', hint: '', status }))
});

void test('the queue holds only photos not sent yet, in bundle order', () => {
	const queue = photoQueue([bundle('kitchen', 'checking', 'todo'), bundle('beds', 'todo')]);
	assert.deepEqual(
		queue.map((item) => item.task.key),
		['kitchen-1', 'beds-0']
	);
});

void test('a bundle is on track once every photo is sent and none rejected', () => {
	assert.equal(isBundleOnTrack(bundle('a', 'checking', 'approved')), true);
	assert.equal(isBundleOnTrack(bundle('a', 'checking', 'todo')), false);
	assert.equal(isBundleOnTrack(bundle('a', 'checking', 'rejected')), false);
});

void test('counts sent photos across bundles', () => {
	assert.deepEqual(photosSent([bundle('a', 'checking', 'todo'), bundle('b', 'rejected')]), {
		sent: 2,
		total: 3
	});
});

void test('money on track never passes the cap', () => {
	const bundles = [bundle('a', 'checking'), bundle('b', 'approved'), bundle('c', 'todo')];
	assert.equal(onTrackAmount(bundles, 100), 40);
	assert.equal(onTrackAmount(bundles, 30), 30);
});

void test('each photo on track earns its share of the bundle, rounded down to the cent', () => {
	assert.equal(onTrackAmount([bundle('a', 'checking', 'approved', 'rejected')], 100), 13.33);
	assert.equal(onTrackAmount([bundle('a', 'approved', 'todo')], 100), 10);
});

void test('money is only promised once the host approved everything on track', () => {
	assert.equal(isOnTrackApproved([bundle('a', 'approved'), bundle('b', 'todo')]), true);
	assert.equal(isOnTrackApproved([bundle('a', 'approved'), bundle('b', 'checking')]), false);
	assert.equal(isOnTrackApproved([bundle('a', 'rejected')]), false);
});

void test('cleaning fee shares are added exactly, not averaged across the bundle', () => {
	const task = (share: number, status: 'checking' | 'todo') => ({
		key: `${share}-${status}`,
		label: 'Chore',
		hint: '',
		status,
		share
	});
	const bundle = {
		key: 'kitchen',
		label: 'Kitchen',
		amount: 17.15,
		status: 'checking' as const,
		tasks: [task(8.57, 'todo'), task(8.58, 'checking')]
	};
	assert.equal(onTrackAmount([bundle], 60), 8.58);
});
