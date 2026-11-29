import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SignInStartup } from './signInStartup.ts';

void test('a read made before the app starts does not wait for sign-in and is remembered once', () => {
	const startup = new SignInStartup();
	assert.equal(startup.cannotAnswerYet(), true);
	startup.start();
	assert.equal(startup.takeAskedTooEarly(), true);
	assert.equal(startup.takeAskedTooEarly(), false);
});

void test('a read made after the app starts waits for sign-in', () => {
	const startup = new SignInStartup();
	startup.start();
	assert.equal(startup.cannotAnswerYet(), false);
	assert.equal(startup.takeAskedTooEarly(), false);
});
