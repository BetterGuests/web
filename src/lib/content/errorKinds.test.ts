import assert from 'node:assert/strict';
import test from 'node:test';
import { problemFor } from './errorKinds.ts';

void test('a signed out visitor is asked to sign in', () => {
	const problem = problemFor(401);
	assert.equal(problem.action, 'signIn');
	assert.equal(problem.title, 'Sign in to continue');
});

void test('an unreachable server reads as offline and can be retried', () => {
	const problem = problemFor(0);
	assert.equal(problem.offline, true);
	assert.equal(problem.action, 'retry');
	assert.match(problem.image, /lantern/);
});

void test('a missing or forbidden page offers no retry', () => {
	for (const status of [403, 404, 410]) assert.equal(problemFor(status).action, 'none');
	assert.match(problemFor(404).image, /compass/);
});

void test('server and unexpected failures can be retried', () => {
	for (const status of [400, 409, 429, 500, 503]) assert.equal(problemFor(status).action, 'retry');
	assert.match(problemFor(500).image, /trail-sign/);
});

void test('a missing page says so in one line', () => {
	const problem = problemFor(404);
	assert.equal(problem.title, 'That page does not exist');
	assert.equal(problem.message, '');
});

void test('no error message runs past one short sentence', () => {
	for (const status of [0, 301, 400, 401, 403, 404, 410, 429, 500, 502, 503, 504]) {
		const { message } = problemFor(status);
		assert.ok(message.length <= 40, `${status}: ${message}`);
	}
});
