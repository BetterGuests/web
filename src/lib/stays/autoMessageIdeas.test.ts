import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FILL_INS, MAX_AUTO_MESSAGE_BODY, MAX_AUTO_MESSAGE_NAME } from './autoMessages.ts';
import { IDEAS, iconFor, remainingIdeas } from './autoMessageIdeas.ts';

void test('every idea is a complete draft that fits the limits', () => {
	for (const idea of IDEAS) {
		assert.ok(idea.name.trim() !== '' && idea.name.length <= MAX_AUTO_MESSAGE_NAME);
		assert.ok(idea.body.trim() !== '' && idea.body.length <= MAX_AUTO_MESSAGE_BODY);
	}
});

void test('ideas only use fill-ins that exist', () => {
	const known = new Set<string>(FILL_INS.map(({ token }) => token));
	for (const idea of IDEAS) {
		for (const token of idea.body.match(/\{[a-z_]+\}/g) ?? []) {
			assert.ok(known.has(token), `${idea.name} uses ${token}`);
		}
	}
});

void test('idea names are unique', () => {
	assert.equal(new Set(IDEAS.map((idea) => idea.name.toLowerCase())).size, IDEAS.length);
});

void test('an idea disappears once a message with its name exists', () => {
	const left = remainingIdeas([{ name: ' wi-fi ' }]);
	assert.equal(left.length, IDEAS.length - 1);
	assert.ok(!left.some((idea) => idea.name === 'Wi-Fi'));
});

void test('a saved message gets its idea icon, else one for its timing', () => {
	assert.equal(iconFor({ name: 'Parking', trigger: 'check_in_day' }), 'parking');
	assert.equal(iconFor({ name: 'My own', trigger: 'check_out_eve' }), 'checkout');
});
