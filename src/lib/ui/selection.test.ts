import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toggleAll, toggleOne } from '#lib/ui/selection.ts';

void test('tapping a card selects it and tapping again clears it', () => {
	const once = toggleOne([], 'a');
	assert.deepEqual(once, ['a']);
	assert.deepEqual(toggleOne(once, 'a'), []);
});

void test('select all picks everything, then clears when everything is picked', () => {
	assert.deepEqual(toggleAll(['b'], ['a', 'b']), ['a', 'b']);
	assert.deepEqual(toggleAll(['a', 'b'], ['a', 'b']), []);
});

void test('select all on an empty list selects nothing', () => {
	assert.deepEqual(toggleAll([], []), []);
});
