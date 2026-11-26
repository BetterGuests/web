import assert from 'node:assert/strict';
import { test } from 'node:test';
import { idCheckPath, isHostingReturn, needsIdCheck, verifyBackLink } from '#lib/auth/hostGate.ts';
import type { VerificationStatus } from '#lib/auth/types.ts';

const PROOF = '/hosting/listings/abc-123/proof';

void test('a host with a current ID check goes straight to the proof upload', () => {
	assert.equal(needsIdCheck({ status: 'completed', verified: true }), false);
});

void test('a host whose check is out of date has to verify again, matching the publish rule', () => {
	assert.equal(needsIdCheck({ status: 'stale', verified: false }), true);
});

void test('a verified host with a newer check in review is not blocked', () => {
	assert.equal(needsIdCheck({ status: 'needs_review', verified: true }), false);
});

void test('every other state sends the host to the ID check', () => {
	const unfinished: VerificationStatus[] = [
		'none',
		'created',
		'pending',
		'needs_review',
		'failed',
		'declined',
		'expired'
	];
	for (const status of unfinished) {
		assert.equal(needsIdCheck({ status, verified: false }), true, status);
	}
});

void test('the ID check path carries an encoded return address', () => {
	assert.equal(idCheckPath(PROOF), '/verify?next=%2Fhosting%2Flistings%2Fabc-123%2Fproof');
	assert.equal(new URL(idCheckPath(PROOF), 'https://x.test').searchParams.get('next'), PROOF);
});

void test('an unverified host is never sent back to the page that redirects them', () => {
	assert.deepEqual(verifyBackLink(PROOF, false), { href: '/hosting', label: 'Back to hosting' });
});

void test('a newly verified host continues to the listing', () => {
	assert.deepEqual(verifyBackLink(PROOF, true), {
		href: PROOF,
		label: 'Continue to your listing'
	});
});

void test('profile and trip return links are unchanged', () => {
	assert.deepEqual(verifyBackLink('/account', false), {
		href: '/account',
		label: 'Back to my profile'
	});
	assert.deepEqual(verifyBackLink('/book/42', true), {
		href: '/book/42',
		label: 'Back to my trip'
	});
});

void test('only paths inside hosting count as a hosting return', () => {
	assert.equal(isHostingReturn(PROOF), true);
	assert.equal(isHostingReturn('/hosting-tips'), false);
	assert.equal(isHostingReturn('/account'), false);
	assert.equal(isHostingReturn(null), false);
});
