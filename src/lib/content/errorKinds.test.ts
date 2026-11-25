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
