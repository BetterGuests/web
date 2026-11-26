import assert from 'node:assert/strict';
import { test } from 'node:test';
import { authorityRule, missingFromSubmission } from './authority.ts';

const owner = { name: 'Sam Owner', contact: 'sam@example.test', expiresOn: '2027-01-01' };
const today = '2026-11-25';

void test('a renter can only use a lease', () => {
	assert.deepEqual(authorityRule('renter').documents, ['lease']);
});

void test('an unknown connection falls back to owner', () => {
	assert.equal(authorityRule('friend').value, 'owner');
});

void test('a manager is asked for the agreement before the owner', () => {
	const rule = authorityRule('property_manager');
	assert.match(missingFromSubmission(rule, true, [], owner, today), /management agreement/);
	assert.equal(missingFromSubmission(rule, true, ['management_agreement'], owner, today), '');
});

void test('ended permission is refused', () => {
	const rule = authorityRule('renter');
	const ended = { ...owner, expiresOn: '2026-11-24' };
	assert.match(
		missingFromSubmission(rule, true, ['landlord_permission'], ended, today),
		/permission ends/
	);
});

void test('a company owner may skip the optional letter', () => {
	const rule = authorityRule('company_owner');
	assert.equal(missingFromSubmission(rule, true, ['company_registration'], owner, today), '');
});
