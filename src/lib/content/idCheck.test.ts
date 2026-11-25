import assert from 'node:assert/strict';
import { test } from 'node:test';
import { idCheckPages } from './idCheck.ts';

void test('onboarding is an intro followed by confirm, scan and selfie in both modes', () => {
	for (const replace of [false, true]) {
		assert.deepEqual(
			idCheckPages(replace).map((page) => page.key),
			['intro', 'confirm', 'scan', 'selfie']
		);
	}
});

void test('every onboarding page has a unique key, a title and a body', () => {
	const pages = idCheckPages(false);
	assert.equal(new Set(pages.map((page) => page.key)).size, pages.length);
	for (const page of pages) {
		assert.ok(page.title.length > 0 && page.body.length > 0, page.key);
	}
});

void test('the intro is worded differently when changing an ID', () => {
	const [fresh] = idCheckPages(false);
	const [changing] = idCheckPages(true);
	assert.notEqual(fresh.title, changing.title);
	assert.match(changing.body, /current check stays active/);
});
