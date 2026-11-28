import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_CHECKOUT_ITEMS, checkoutChecklist } from './journey.ts';

void test('host checkout notes become one item per line', () => {
	const notes = '- Start the dishwasher\n- Towels in the tub\n\n3) Lock the side gate';
	assert.deepEqual(checkoutChecklist(notes), [
		'Start the dishwasher',
		'Towels in the tub',
		'Lock the side gate'
	]);
});

void test('a single paragraph of notes splits into sentences', () => {
	assert.deepEqual(checkoutChecklist('Strip the beds. Leave keys on the hook!'), [
		'Strip the beds.',
		'Leave keys on the hook!'
	]);
});

void test('no notes falls back to the standard checklist', () => {
	assert.deepEqual(checkoutChecklist('   '), DEFAULT_CHECKOUT_ITEMS);
});

void test('long notes stay bite sized', () => {
	const many = Array.from({ length: 9 }, (_, i) => `Item ${i + 1}`).join('\n');
	assert.equal(checkoutChecklist(many).length, 6);
	const [long = ''] = checkoutChecklist('x'.repeat(200));
	assert.ok(long.length <= 90 && long.endsWith('…'));
});
