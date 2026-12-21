import assert from 'node:assert/strict';
import { test } from 'node:test';
import { webLink } from './webLink.ts';

void test('http and https links pass through unchanged', () => {
	const signed = 'https://bucket.example.com/messages/a/b/c.checked?X-Amz-Signature=abc';
	assert.equal(webLink(signed), signed);
	assert.equal(webLink('http://localhost:9000/photo.jpg'), 'http://localhost:9000/photo.jpg');
});

void test('script, data and broken links are dropped', () => {
	for (const url of [
		'javascript:alert(1)',
		' JavaScript:alert(1)',
		'data:text/html,<script>alert(1)</script>',
		'vbscript:x',
		'/relative/path',
		'not a url',
		'',
		null,
		undefined
	]) {
		assert.equal(webLink(url), undefined, String(url));
	}
});
