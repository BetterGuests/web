import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	hostPaymentsCopy,
	hostPaymentsStage,
	signUpLink,
	signUpProblem
} from '#lib/stays/hostPayments.ts';

const reply = (status: string, checking = false, on = true) => ({
	status,
	stripe_is_checking: checking,
	guest_payments_on: on
});

void test('the stage follows the server reply', () => {
	assert.equal(hostPaymentsStage(reply('not_started')), 'not_started');
	assert.equal(hostPaymentsStage(reply('needs_details')), 'needs_details');
	assert.equal(hostPaymentsStage(reply('needs_details', true)), 'checking');
	assert.equal(hostPaymentsStage(reply('ready')), 'ready');
});

void test('off wins over every status, and an empty reply counts as off', () => {
	assert.equal(hostPaymentsStage(reply('ready', false, false)), 'off');
	assert.equal(hostPaymentsStage(undefined), 'off');
});

void test('an unknown status is an error, not a guess', () => {
	assert.throws(() => hostPaymentsStage(reply('paid')));
});

void test('only the steps a host can act on have a button', () => {
	assert.equal(hostPaymentsCopy('not_started').action, 'Start sign-up');
	assert.equal(hostPaymentsCopy('needs_details').action, 'Continue sign-up');
	for (const stage of ['off', 'checking', 'ready'] as const) {
		assert.equal(hostPaymentsCopy(stage).action, undefined);
	}
});

void test('a sign-up link must be a secure address', () => {
	const url = 'https://connect.stripe.com/setup/1';
	assert.equal(signUpLink({ url }), url);
	for (const bad of [{}, { url: '' }, { url: 'http://x' }, { url: 'javascript:alert(1)' }]) {
		assert.throws(() => signUpLink(bad));
	}
});

void test('a refused sign-up says what to do', () => {
	assert.equal(signUpProblem('email_needed'), 'Add an email to your account first.');
	assert.match(signUpProblem(undefined), /could not reach Stripe/);
	assert.match(signUpProblem('something_new'), /could not reach Stripe/);
});
