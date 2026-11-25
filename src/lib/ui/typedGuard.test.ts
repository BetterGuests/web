import assert from 'node:assert/strict';
import { test } from 'node:test';
import { passesGuard } from '#lib/ui/typedGuard.ts';

void test('the word must be typed in full, in any case and with stray spaces', () => {
	assert.equal(passesGuard('delete', 'delete'), true);
	assert.equal(passesGuard('  DELETE ', 'delete'), true);
});

void test('a partial or different word never unlocks the button', () => {
	assert.equal(passesGuard('delet', 'delete'), false);
	assert.equal(passesGuard('delete my account', 'delete'), false);
	assert.equal(passesGuard('', 'delete'), false);
});

void test('a pop-up with no guard word needs nothing typed', () => {
	assert.equal(passesGuard('', ''), true);
});
