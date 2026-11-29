import assert from 'node:assert/strict';
import { test } from 'node:test';
import { securityHeaders, withSecurityHeaders } from './securityHeaders.ts';

void test('stops other sites from framing pages', () => {
	const headers = securityHeaders({ dev: false });
	assert.equal(headers['x-frame-options'], 'DENY');
	assert.equal(headers['content-security-policy'], "frame-ancestors 'none'");
	assert.equal(headers['x-content-type-options'], 'nosniff');
});

void test('only asks browsers to insist on HTTPS outside development', () => {
	assert.ok(securityHeaders({ dev: false })['strict-transport-security']);
	assert.equal(securityHeaders({ dev: true })['strict-transport-security'], undefined);
});

void test('keeps a header a page already set', () => {
	const response = new Response('ok', { headers: { 'referrer-policy': 'no-referrer' } });
	withSecurityHeaders(response, { dev: false });
	assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
	assert.equal(response.headers.get('x-frame-options'), 'DENY');
});

void test('copies responses whose headers are read-only', () => {
	const original = Response.redirect('https://example.com/', 302);
	const result = withSecurityHeaders(original, { dev: false });
	assert.equal(result.status, 302);
	assert.equal(result.headers.get('location'), 'https://example.com/');
	assert.equal(result.headers.get('x-frame-options'), 'DENY');
});
