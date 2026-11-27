import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shownText, withoutPrivateDetails } from './privateDetails.ts';

void test('the offline copy of a conversation never keeps private stay details', () => {
	const page = {
		has_more: false,
		messages: [{ id: 'm1', body: 'Private', details: 'Code 4821', private: true }]
	};
	assert.deepEqual(withoutPrivateDetails(page), {
		has_more: false,
		messages: [{ id: 'm1', body: 'Private', private: true }]
	});
	assert.equal(page.messages[0]?.details, 'Code 4821');
});

void test('a message shows its private details when the server sends them', () => {
	assert.equal(shownText({ body: 'Private', details: 'Code 4821' }), 'Code 4821');
	assert.equal(shownText({ body: 'Hello' }), 'Hello');
});
