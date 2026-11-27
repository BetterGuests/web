import assert from 'node:assert/strict';
import test from 'node:test';
import { QUIET_HOURS_RULE, cleanRules, hostRules } from './houseRules.ts';

void test('a listing whose host never edited rules shows quiet hours', () => {
	assert.deepEqual(hostRules([], false), [QUIET_HOURS_RULE]);
});

void test('a host who removed every rule gets none back', () => {
	assert.deepEqual(hostRules([], true), []);
});

void test('blank rules are dropped before saving', () => {
	assert.deepEqual(cleanRules([' No parties ', '   ']), ['No parties']);
});
