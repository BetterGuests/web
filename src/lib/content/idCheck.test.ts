import assert from 'node:assert/strict';
import { test } from 'node:test';
import { idCheckPages } from './idCheck.ts';

void test('onboarding is an intro followed by confirm, scan and selfie for every purpose', () => {
	for (const purpose of ['book', 'earn', 'change'] as const) {
		assert.deepEqual(
			idCheckPages(purpose).map((page) => page.key),
			['intro', 'confirm', 'scan', 'selfie']
		);
	}
});

void test('every onboarding page has a unique key, a title and a body', () => {
	const pages = idCheckPages('earn');
	assert.equal(new Set(pages.map((page) => page.key)).size, pages.length);
	for (const page of pages) {
		assert.ok(page.title.length > 0 && page.body.length > 0, page.key);
	}
});

void test('the intro is worded differently when changing an ID', () => {
	const [fresh] = idCheckPages('earn');
	const [changing] = idCheckPages('change');
	assert.notEqual(fresh.title, changing.title);
	assert.match(changing.body, /current check stays active/);
});

void test('a first check before booking asks to verify, not to change an ID', () => {
	const [intro] = idCheckPages('book');
	assert.equal(intro.title, 'Verify your ID to book');
	assert.doesNotMatch(intro.body, /different ID/);
});
