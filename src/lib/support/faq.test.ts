import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FAQ_TOPICS, searchFaq } from './faq.ts';
import { liveChatConfig } from './liveChatConfig.ts';

void test('a blank search keeps every topic', () => {
	assert.equal(searchFaq(FAQ_TOPICS, '   '), FAQ_TOPICS);
});

void test('search ignores case and needs every word', () => {
	const found = searchFaq(FAQ_TOPICS, 'CANCEL host');
	assert.ok(found.length > 0);
	for (const topic of found) {
		for (const { question, answer } of topic.questions) {
			const text = `${topic.title} ${question} ${answer}`.toLowerCase();
			assert.ok(text.includes('cancel') && text.includes('host'), question);
		}
	}
});

void test('topics without a match are dropped', () => {
	assert.deepEqual(searchFaq(FAQ_TOPICS, 'zeppelin'), []);
});

void test('topic ids are unique so page links land in one place', () => {
	assert.equal(new Set(FAQ_TOPICS.map(({ id }) => id)).size, FAQ_TOPICS.length);
});

void test('live chat stays off until both ids are set', () => {
	assert.equal(liveChatConfig('', ''), null);
	assert.equal(liveChatConfig('abc123', ''), null);
});

void test('live chat refuses ids that could change the script address', () => {
	assert.equal(liveChatConfig('abc/../evil', 'default'), null);
	assert.deepEqual(liveChatConfig(' abc123 ', 'default'), {
		propertyId: 'abc123',
		widgetId: 'default'
	});
});
