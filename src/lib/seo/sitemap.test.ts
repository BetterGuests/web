import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listingIds, sitemap } from './sitemap.ts';

void test('the sitemap lists the home page and each published stay', () => {
	const ids = listingIds({ listings: [{ id: 'a1' }, { title: 'no id' }, { id: 'b2' }] });

	assert.deepEqual(ids, ['a1', 'b2']);
	assert.equal(
		sitemap('https://better-guests.com', ids),
		'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
			'<url><loc>https://better-guests.com/</loc></url>' +
			'<url><loc>https://better-guests.com/stays/a1</loc></url>' +
			'<url><loc>https://better-guests.com/stays/b2</loc></url></urlset>'
	);
});

void test('an id cannot break out of its URL', () => {
	assert.match(sitemap('https://x.test', ['<a&b>']), /stays\/%3Ca%26b%3E</);
});

void test('a response without listings gives only the home page', () => {
	assert.deepEqual(listingIds({}), []);
});
