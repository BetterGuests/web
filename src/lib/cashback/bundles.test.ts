import assert from 'node:assert/strict';
import test from 'node:test';
import { bundleStatus, isReviewOpen, photoWindow } from './bundles.ts';
import type { CashbackBundle, CashbackMoney, TaskStatus } from './types.ts';

const money: CashbackMoney = {
	earned: 0,
	expected: 0,
	cap: 150,
	photosOpenAt: '2026-07-10T00:00:00Z',
	photosCloseAt: '2026-07-11T18:00:00Z',
	settlesAt: '2026-07-13T18:00:00Z'
};

function bundle(...statuses: TaskStatus[]): CashbackBundle {
	return {
		key: 'kitchen',
		label: 'Kitchen',
		amount: 50,
		status: 'todo',
		tasks: statuses.map((status, index) => ({
			key: String(index),
			label: 'Task',
			hint: 'Hint',
			status
		}))
	};
}

void test('one rejected photo marks the whole bundle rejected', () => {
	assert.equal(bundleStatus(bundle('approved', 'checking', 'rejected')), 'rejected');
});

void test('a bundle with a photo still missing is not done', () => {
	assert.equal(bundleStatus(bundle('approved', 'todo')), 'todo');
});

void test('the photo window opens and closes at the server times', () => {
	assert.equal(photoWindow(money, new Date('2026-07-09T23:59:59Z')), 'before');
	assert.equal(photoWindow(money, new Date('2026-07-10T00:00:00Z')), 'open');
	assert.equal(photoWindow(money, new Date('2026-07-11T18:00:00Z')), 'closed');
});

void test('review closes when the booking settles', () => {
	assert.equal(isReviewOpen(money, new Date('2026-07-13T17:59:59Z')), true);
	assert.equal(isReviewOpen(money, new Date('2026-07-13T18:00:00Z')), false);
});
