import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readRemembered } from './rememberedUser.ts';

function store(entry: object): void {
	Object.defineProperty(globalThis, 'localStorage', {
		configurable: true,
		value: { getItem: () => JSON.stringify(entry) }
	});
}

void test('a remembered email is offered again', () => {
	store({ masked: 'a•••@example.com', identifier: 'ana@example.com' });
	assert.equal(readRemembered()?.identifier, 'ana@example.com');
});

void test('a phone number remembered before email-only sign-in is ignored', () => {
	store({ masked: '••• ••• 4567', kind: 'phone', identifier: '+15551234567' });
	assert.equal(readRemembered(), null);
});
