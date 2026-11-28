import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reviewState, waitingForOtherReview } from './reviewState.ts';

const CLOSES = '2026-11-20T12:00:00Z';
const mine = {
	id: 'r1',
	listingTitle: 'Juniper Cabin',
	authorRole: 'guest' as const,
	authorName: 'Sam',
	rating: 5,
	comment: 'Great',
	createdAt: '2026-11-07T12:00:00Z'
};
const none = { canReview: false, mine: undefined, windowClosesAt: undefined };

void test('a finished stay inside the window is open for a review', () => {
	assert.equal(reviewState({ ...none, canReview: true, windowClosesAt: CLOSES }), 'open');
});

void test('a stay the person reviewed is written', () => {
	assert.equal(reviewState({ ...none, mine, windowClosesAt: CLOSES }), 'written');
});

void test('a finished stay that cannot be reviewed has a closed window', () => {
	assert.equal(reviewState({ ...none, windowClosesAt: CLOSES }), 'closed');
});

void test('a stay that is not finished is not open yet', () => {
	assert.equal(reviewState(none), 'not_yet');
});

void test('before the window ends the page says the other review can still arrive', () => {
	const line = waitingForOtherReview('Dana', CLOSES, new Date('2026-11-19T12:00:00Z'));
	assert.match(line, /^If Dana writes a review/);
	assert.match(line, /November 20\.$/);
});

void test('once the window ends the page stops promising the other review', () => {
	assert.equal(
		waitingForOtherReview('Dana', CLOSES, new Date(CLOSES)),
		'The time to review this stay has passed. Dana did not write a review.'
	);
});

void test('without a window there is nothing to say', () => {
	assert.equal(waitingForOtherReview('Dana', undefined), '');
});
