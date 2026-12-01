import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	codeExpired,
	desktopStep,
	handoffLink,
	openingStep,
	photoTips,
	readyToSend,
	sidesFor,
	stopsPolling,
	takeHandoffToken,
	tokenFromFragment,
	updateStanding
} from './flow.ts';
import { isCacheableRead } from '../api/readCachePolicy.ts';
import type { IdSession, SessionState } from './types.ts';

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

const session = (state: SessionState): IdSession => ({ ...base, state });
const verified = { status: 'completed' as const, verified: true };
const unverified = { status: 'none' as const, verified: false };

void test('a verified visitor leaves the ID check unless they came to update', () => {
	const arrival = { standing: verified, latest: session('verified'), next: '/account' };
	assert.deepEqual(openingStep({ ...arrival, updating: false }), {
		step: 'leave',
		path: '/account'
	});
	assert.deepEqual(openingStep({ ...arrival, updating: true }), { step: 'disclosure' });
});

void test('an update already in review shows its progress instead of a second check', () => {
	for (const state of ['processing', 'manual_review'] as const) {
		const latest = session(state);
		assert.deepEqual(
			openingStep({ standing: verified, latest, next: '/account', updating: true }),
			{ step: 'result', session: latest }
		);
	}
});

void test('a rejected or abandoned update can be started again', () => {
	for (const state of ['rejected', 'cancelled', 'expired'] as const) {
		assert.deepEqual(
			openingStep({
				standing: verified,
				latest: session(state),
				next: '/account',
				updating: true
			}),
			{ step: 'disclosure' }
		);
	}
});

void test('a lapsed approval starts a new check', () => {
	assert.deepEqual(
		openingStep({
			standing: unverified,
			latest: session('verified'),
			next: null,
			updating: false
		}),
		{ step: 'disclosure' }
	);
});

void test('settings offer an update unless one is already being checked', () => {
	assert.equal(updateStanding(null), 'open');
	assert.equal(updateStanding(session('verified')), 'open');
	assert.equal(updateStanding(session('manual_review')), 'pending');
	assert.equal(updateStanding(session('rejected')), 'declined');
});
