import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	idCheckPath,
	isOnboardingReturn,
	needsIdCheck,
	verifyBackLink
} from '#lib/auth/hostGate.ts';
import type { VerificationStatus } from '#lib/auth/types.ts';

const IMPORT_STEP = '/onboarding/step-2-import';

void test('a host with a current ID check goes straight to importing', () => {
	assert.equal(needsIdCheck({ status: 'completed', verified: true }), false);
});

void test('a host whose check is out of date has to verify again', () => {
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
	assert.equal(idCheckPath(IMPORT_STEP), '/verify?next=%2Fonboarding%2Fstep-2-import');
	assert.equal(
		new URL(idCheckPath(IMPORT_STEP), 'https://x.test').searchParams.get('next'),
		IMPORT_STEP
	);
});

void test('an unverified host is never sent back to the page that redirects them', () => {
	assert.deepEqual(verifyBackLink(IMPORT_STEP, false), {
		href: '/',
		label: 'Back to home'
	});
});

void test('a newly verified host continues setup', () => {
	assert.deepEqual(verifyBackLink(IMPORT_STEP, true), {
		href: IMPORT_STEP,
		label: 'Continue setup'
	});
});

void test('profile and trip return links are unchanged', () => {
	assert.deepEqual(verifyBackLink('/account', false), {
		href: '/account',
		label: 'Back to my profile'
	});
	assert.deepEqual(verifyBackLink('/trips/42', true), {
		href: '/trips/42',
		label: 'Back to my trip'
	});
});

void test('only paths inside onboarding count as an onboarding return', () => {
	assert.equal(isOnboardingReturn(IMPORT_STEP), true);
	assert.equal(isOnboardingReturn('/onboarding-tips'), false);
	assert.equal(isOnboardingReturn('/account'), false);
	assert.equal(isOnboardingReturn(null), false);
});
