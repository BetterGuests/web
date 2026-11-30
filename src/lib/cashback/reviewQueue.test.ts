import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reviewQueue, stayPhotos } from './reviewQueue.ts';
import type { CashbackBundle, PendingSubmission, TaskStatus } from './types.ts';

function bundle(...statuses: TaskStatus[]): CashbackBundle {
	return {
		key: 'bundle',
		label: 'Bundle',
		amount: 1000,
		status: 'todo',
		tasks: statuses.map((status, index) => ({
			key: `task-${index}`,
			label: 'Beds',
			hint: '',
			status
		}))
	};
}

function submission(id: string): PendingSubmission {
	return {
		id,
		bookingId: 'booking',
		taskLabel: 'Beds',
		listingTitle: 'Cabin',
		guestName: 'Sam',
		startsOn: '2026-11-20',
		endsOn: '2026-11-22',
		photoUrl: '',
		createdAt: '2026-11-22T10:00:00Z'
	};
}

void test('nothing sent reads as already reviewed', () => {
	assert.equal(reviewQueue([], []).state, 'reviewed');
});

void test('reviewing the last photo flips the queue to already reviewed', () => {
	assert.deepEqual(reviewQueue([submission('a')], ['a']), {
		state: 'reviewed',
		title: 'Photos already reviewed'
	});
});

void test('only unreviewed photos stay in the queue and are counted', () => {
	const queue = reviewQueue([submission('a'), submission('b')], ['a']);
	assert.ok(queue.state === 'waiting');
	assert.deepEqual(
		queue.items.map((item) => item.id),
		['b']
	);
	assert.match(queue.summary, /^1 photo is waiting/);
});

void test('a stay with no photos does not claim they were reviewed', () => {
	assert.equal(stayPhotos([bundle('todo', 'todo')]), 'none_sent');
});

void test('one unchecked photo keeps the stay waiting', () => {
	assert.equal(stayPhotos([bundle('approved'), bundle('checking')]), 'waiting');
});

void test('approved or rejected photos with none left read as reviewed', () => {
	assert.equal(stayPhotos([bundle('rejected', 'todo')]), 'reviewed');
	assert.equal(stayPhotos([bundle('approved')]), 'reviewed');
});
