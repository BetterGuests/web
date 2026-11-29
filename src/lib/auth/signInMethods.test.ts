import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keepsAnotherWayIn } from './signInMethods.ts';

const verified = { verification: { status: 'verified' } };
const unverified = { verification: { status: 'unverified' } };
const google = { id: 'google', ...verified };
const facebook = { id: 'facebook', ...verified };

void test('a provider can go when a verified email stays', () => {
	assert.equal(
		keepsAnotherWayIn({ emailAddresses: [verified], externalAccounts: [google] }, 'google'),
		true
	);
});

void test('a provider can go when another connected provider stays', () => {
	assert.equal(
		keepsAnotherWayIn({ emailAddresses: [], externalAccounts: [google, facebook] }, 'google'),
		true
	);
});

void test('the only way in cannot be removed', () => {
	assert.equal(
		keepsAnotherWayIn({ emailAddresses: [], externalAccounts: [google] }, 'google'),
		false
	);
});

void test('unverified emails and unfinished connections do not count', () => {
	const user = {
		emailAddresses: [unverified],
		externalAccounts: [google, { id: 'facebook', ...unverified }]
	};
	assert.equal(keepsAnotherWayIn(user, 'google'), false);
});

void test('an unfinished connection can be removed when a verified one stays', () => {
	const user = {
		emailAddresses: [],
		externalAccounts: [google, { id: 'facebook', ...unverified }]
	};
	assert.equal(keepsAnotherWayIn(user, 'facebook'), true);
});
