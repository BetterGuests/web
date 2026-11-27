import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSuspendedRefusal } from './suspended.ts';

void test('only the ban refusal counts as a suspended account', () => {
	assert.equal(isSuspendedRefusal(403, 'account_banned'), true);
	assert.equal(isSuspendedRefusal(403, 'verification_required'), false);
	assert.equal(isSuspendedRefusal(401, 'account_banned'), false);
});
