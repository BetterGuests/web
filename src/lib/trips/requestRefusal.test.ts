import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requestRefusal } from './requestRefusal.ts';

void test('a refusal names the guest and shows the server reason', () => {
	assert.equal(
		requestRefusal('Sam', { status: 409, message: 'those dates are no longer open' }),
		'We could not update Sam’s request. Those dates are no longer open.'
	);
});

void test('a server crash or lost connection never shows raw error text', () => {
	assert.match(
		requestRefusal('Sam', { status: 500, message: 'pq: deadlock' }),
		/Something went wrong/
	);
	assert.match(requestRefusal('Sam', { status: 0, message: 'fetch failed' }), /offline/);
});

void test('a refusal with no reason still says it failed', () => {
	assert.match(requestRefusal('Sam', { status: 400, message: '' }), /did not go through/);
});
