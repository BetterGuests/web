import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeError } from './errors.ts';

void test('an unrecognised Clerk error shows the reason Clerk gave', () => {
	const error = {
		errors: [{ code: 'some_new_code', longMessage: 'Monthly email limit reached.' }]
	};
	assert.equal(describeError(error), 'Monthly email limit reached.');
});

void test('a recognised Clerk error keeps our own wording', () => {
	const error = { errors: [{ code: 'form_code_incorrect', longMessage: 'Incorrect code' }] };
	assert.equal(describeError(error), 'Wrong code. Try again.');
});

void test('an error without a Clerk reason uses the general message', () => {
	assert.equal(describeError(new Error('internal detail')), 'Something went wrong. Try again.');
});
