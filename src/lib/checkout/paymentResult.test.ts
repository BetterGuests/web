import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resultForError, resultForStatus } from './paymentResult.ts';

void test('a decline code wins over the general error code', () => {
	assert.equal(
		resultForError({
			type: 'card_error',
			code: 'card_declined',
			decline_code: 'insufficient_funds'
		}),
		'insufficient'
	);
});

void test('known card errors map to their own screen', () => {
	assert.equal(resultForError({ type: 'card_error', code: 'expired_card' }), 'expired');
	assert.equal(resultForError({ type: 'card_error', code: 'card_declined' }), 'declined');
	assert.equal(
		resultForError({
			type: 'invalid_request_error',
			code: 'payment_intent_authentication_failure'
		}),
		'authentication'
	);
});

void test('an unknown decline code still reads as declined', () => {
	assert.equal(resultForError({ type: 'card_error', decline_code: 'fraudulent' }), 'declined');
});

void test('a typo in the form stays on the form instead of a result screen', () => {
	assert.equal(resultForError({ type: 'validation_error', code: 'incomplete_number' }), null);
});

void test('network failures and unknown errors', () => {
	assert.equal(resultForError({ type: 'api_connection_error' }), 'offline');
	assert.equal(resultForError({ type: 'api_error' }), 'failed');
});

void test('a held card counts as success', () => {
	assert.equal(resultForStatus('requires_capture'), 'success');
	assert.equal(resultForStatus('succeeded'), 'success');
	assert.equal(resultForStatus('processing'), 'delayed');
	assert.equal(resultForStatus('requires_action'), 'authentication');
	assert.equal(resultForStatus('requires_payment_method'), 'failed');
});
