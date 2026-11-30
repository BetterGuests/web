import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	codeExpired,
	desktopStep,
	handoffLink,
	photoTips,
	readyToSend,
	sidesFor,
	stopsPolling,
	takeHandoffToken,
	tokenFromFragment
} from './flow.ts';
import { isCacheableRead } from '../api/readCachePolicy.ts';
import type { IdSession } from './types.ts';

const base: IdSession = {
	id: 's1',
	state: 'awaiting_document',
	documentType: null,
	expiresAt: '',
	assurance: 'none',
	reviewReasons: [],
	decisionReason: '',
	sidesUploaded: [],
	phoneConnected: false,
	documentsDeleted: false,
	issuingCountry: '',
	issuingRegion: '',
	documentExpiresMonth: '',
	selfieRequired: false
};

void test('the phone link keeps the token in the fragment, out of server logs', () => {
	const link = handoffLink('https://betterguests.test', 'abcDEF123_-abcDEF123_-xyz');
	const url = new URL(link);
	assert.equal(url.pathname, '/verify/continue');
	assert.equal(url.search, '');
	assert.equal(tokenFromFragment(url.hash), 'abcDEF123_-abcDEF123_-xyz');
});

void test('malformed fragments are ignored', () => {
	assert.equal(tokenFromFragment(''), null);
	assert.equal(tokenFromFragment('#t=short'), null);
	assert.equal(tokenFromFragment('#t=<script>alert(1)</script>aaaaaaaaaaaa'), null);
	assert.equal(tokenFromFragment('#other=abcDEF123_-abcDEF123_-xyz'), null);
});

void test('licenses need both sides and passports the photo page', () => {
	assert.deepEqual(sidesFor('drivers_license'), ['front', 'back']);
	assert.deepEqual(sidesFor('passport'), ['passport']);
	assert.equal(readyToSend({ ...base, documentType: 'state_id', sidesUploaded: ['front'] }), false);
	assert.equal(
		readyToSend({ ...base, documentType: 'state_id', sidesUploaded: ['back', 'front'] }),
		true
	);
});

void test('the desktop shows each stage of the phone flow', () => {
	assert.equal(desktopStep(base), 'waiting');
	assert.equal(desktopStep({ ...base, phoneConnected: true }), 'connected');
	assert.equal(desktopStep({ ...base, state: 'document_received' }), 'capturing');
	assert.equal(desktopStep({ ...base, state: 'manual_review' }), 'review');
	assert.equal(desktopStep({ ...base, state: 'verified' }), 'verified');
	assert.equal(desktopStep({ ...base, state: 'rejected' }), 'unsuccessful');
	assert.equal(desktopStep({ ...base, state: 'expired' }), 'expired');
	assert.equal(stopsPolling('manual_review'), false);
	assert.equal(stopsPolling('verified'), true);
});

void test('capture problems become tips, not blockers', () => {
	assert.deepEqual(photoTips(['blurry', 'unknown']).length, 1);
	assert.deepEqual(photoTips([]), []);
});

void test('ID check responses are never saved in browser storage', () => {
	assert.equal(isCacheableRead('GET', '/api/v1/identity/status'), false);
	assert.equal(isCacheableRead('GET', '/api/v1/identity/sessions/s1/status'), false);
	assert.equal(isCacheableRead('GET', '/api/v1/admin/identity/reviews'), false);
});

void test('the stashed token is read once and then forgotten', () => {
	const scope: { __bgIdHandoff?: string } = { __bgIdHandoff: '#t=abcDEF123_-abcDEF123_-xyz' };
	assert.equal(takeHandoffToken(scope, ''), 'abcDEF123_-abcDEF123_-xyz');
	assert.equal(scope.__bgIdHandoff, undefined);
	assert.equal(takeHandoffToken(scope, ''), null);
});

void test('the code only expires while no phone has used it', () => {
	assert.equal(codeExpired(base, 1000, 999), false);
	assert.equal(codeExpired(base, 1000, 1000), true);
	assert.equal(codeExpired({ ...base, phoneConnected: true }, 1000, 5000), false);
	assert.equal(codeExpired({ ...base, state: 'document_received' }, 1000, 5000), false);
});

void test('a check that requires a selfie cannot be sent without one', () => {
	const session = {
		...base,
		documentType: 'passport' as const,
		selfieRequired: true,
		sidesUploaded: ['passport' as const]
	};
	assert.deepEqual(sidesFor('passport', true), ['passport', 'selfie']);
	assert.equal(readyToSend(session), false);
	assert.equal(readyToSend({ ...session, sidesUploaded: ['passport', 'selfie'] }), true);
});
