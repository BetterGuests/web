import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cashbackHeadline } from './cashbackHeadline.ts';

const unpaid = { refund: undefined, paidOut: false, approved: false };

void test('photos the host has not checked are waiting, not being sent', () => {
	assert.equal(cashbackHeadline('$20', unpaid), '$20 waiting on your host.');
});

void test('accepted photos and a started refund are on the way', () => {
	assert.equal(cashbackHeadline('$20', { ...unpaid, approved: true }), '$20 on the way.');
	assert.equal(cashbackHeadline('$20', { ...unpaid, refund: 'pending' }), '$20 on the way.');
});

void test('a failed refund is never on the way', () => {
	assert.equal(
		cashbackHeadline('$20', { refund: 'failed', paidOut: false, approved: true }),
		'$20 did not reach your card.'
	);
});

void test('sent money reads as back', () => {
	assert.equal(
		cashbackHeadline('$20', { refund: 'succeeded', paidOut: true, approved: true }),
		'$20 back.'
	);
});
