import assert from 'node:assert/strict';
import { test } from 'node:test';
import { authorityRule } from './authority.ts';

void test('a renter can only use a lease', () => {
	assert.deepEqual(authorityRule('renter').documents, ['lease']);
});

void test('an unknown connection falls back to owner', () => {
	assert.equal(authorityRule('friend').value, 'owner');
});
