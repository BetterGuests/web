import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PAYMENTS_STATES, paymentsCopy, paymentsState } from './paymentsCopy.ts';

void test('every state the server sends reads back as itself', () => {
	for (const state of PAYMENTS_STATES) assert.equal(paymentsState(state), state);
});

void test('an unknown state is treated as not started', () => {
	assert.equal(paymentsState(''), 'not_started');
	assert.equal(paymentsState('APPROVED'), 'not_started');
});

void test('only states the host can move forward offer a setup button', () => {
	const acting = PAYMENTS_STATES.filter((state) => paymentsCopy(state).action);
	assert.deepEqual(acting, ['not_started', 'in_progress', 'ready_to_sign', 'needs_attention']);
	for (const state of PAYMENTS_STATES) {
		const copy = paymentsCopy(state);
		assert.match(copy.title, /^[A-Z]/);
		assert.match(copy.detail, /[.]$/);
	}
});
