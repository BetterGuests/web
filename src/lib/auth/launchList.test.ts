import assert from 'node:assert/strict';
import { test } from 'node:test';
import { launchEmailOf, launchMessage } from './launchList.ts';

void test('the primary email is the one put on the launch list, lower-cased', () => {
	assert.equal(
		launchEmailOf({ primaryEmailAddress: { emailAddress: ' Ana@Example.com ' } }),
		'ana@example.com'
	);
});

void test('an account without an email has no launch email', () => {
	assert.equal(launchEmailOf({ primaryEmailAddress: null }), null);
	assert.equal(launchEmailOf({}), null);
});

void test('no user yet has no launch email', () => {
	assert.equal(launchEmailOf(null), null);
	assert.equal(launchEmailOf(undefined), null);
});

void test('a malformed primary email is not put on the list', () => {
	assert.equal(launchEmailOf({ primaryEmailAddress: { emailAddress: 'not-an-email' } }), null);
});

void test('the message names the address we will email at launch', () => {
	assert.equal(launchMessage('ana@example.com'), 'We’ll email ana@example.com at launch.');
});

void test('without an email the message makes no email promise', () => {
	assert.equal(launchMessage(null), 'We’ll email you at launch.');
});
