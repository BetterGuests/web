import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cancelledHeadline, parseCancelledBy } from './cancellation.ts';

void test('a team cancellation is not blamed on the guest', () => {
	assert.equal(parseCancelledBy('team'), 'team');
	assert.equal(parseCancelledBy('something else'), 'guest');
	assert.equal(cancelledHeadline('team'), 'Better Guests cancelled this stay');
});
