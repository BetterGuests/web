import assert from 'node:assert/strict';
import { test } from 'node:test';
import { consentRequestFrom } from './oauthConsentRequest.ts';

void test('reads the fields an AI app sends and ignores everything else', () => {
	const request = consentRequestFrom(
		new URLSearchParams('client_id=c&redirect_uri=https%3A%2F%2Fx.test%2Fcb&state=s&evil=1')
	);
	assert.equal(request.client_id, 'c');
	assert.equal(request.redirect_uri, 'https://x.test/cb');
	assert.equal(request.state, 's');
	assert.equal(request.code_challenge, '');
	assert.equal('evil' in request, false);
});
