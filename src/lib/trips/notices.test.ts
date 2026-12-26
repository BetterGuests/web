import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requestDecidedNotice } from './notices.ts';

void test('a decided request names the guest and the next step', () => {
	assert.equal(requestDecidedNotice('approve', 'Sam'), 'Approved. Sam is confirmed.');
	assert.equal(requestDecidedNotice('approve', 'Sam', 'paid'), 'Approved. Sam is confirmed.');
	assert.equal(requestDecidedNotice('approve', 'Sam', 'charging'), 'Approved. Payment pending.');
	assert.equal(requestDecidedNotice('decline', 'Sam'), 'Request from Sam denied.');
});
