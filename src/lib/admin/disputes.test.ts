import assert from 'node:assert/strict';
import { test } from 'node:test';
import { disputeStatusLabel, reversalNote, type PaymentDispute } from './disputes.ts';

const OPEN: PaymentDispute = {
	id: 'dp_1',
	listingTitle: 'House',
	hostName: 'Sam',
	status: 'needs_response',
	reason: 'fraudulent',
	amountCents: 4000,
	currency: 'usd',
	paidOutCents: 5000,
	reversibleCents: 4000,
	reversedCents: 0,
	canReverse: true
};

const dollars = (cents: number) => `$${cents / 100}`;

void test('a dispute status reads as words, including ones we have not seen', () => {
	assert.equal(disputeStatusLabel('warning_closed'), 'Inquiry closed');
	assert.equal(disputeStatusLabel('brand_new_state'), 'brand new state');
});

void test('the note says what can still happen to the payout', () => {
	const note = (change: Partial<PaymentDispute>) => reversalNote({ ...OPEN, ...change }, dollars);
	assert.equal(note({}), 'The host was paid $50.');
	assert.equal(note({ paidOutCents: 0 }), 'The host has not been paid for this stay.');
	assert.equal(note({ status: 'won' }), 'Closed in our favour. The host keeps the payout.');
	assert.equal(note({ reversibleCents: 0 }), 'The whole payout has already been taken back.');
	assert.match(note({ canReverse: false }), /your booking/);
	assert.equal(note({ reversedCents: 4000 }), '$40 taken back from the host.');
	assert.match(note({ reversedCents: 4000, status: 'won' }), /send it to the host again/);
});
