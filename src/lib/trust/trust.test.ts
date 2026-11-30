import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toE164 } from '#lib/auth/linkPhone.ts';
import { AGREEMENT_SECTIONS, AGREEMENT_VERSION } from './agreement.ts';
import { basicsPath, parseTrustStatus } from './status.ts';

void test('US numbers typed any common way become E.164', () => {
	for (const typed of [
		'618 555 0100',
		'(618) 555-0100',
		'618.555.0100',
		'1 618 555 0100',
		'+1 618 555 0100'
	]) {
		assert.equal(toE164(typed), '+16185550100', typed);
	}
	assert.equal(toE164('+44 20 7946 0958'), '+442079460958');
});

void test('anything that is not a phone number is refused', () => {
	for (const typed of ['', '555 0100', 'call me', '+1', '61855501001234567']) {
		assert.equal(toE164(typed), '', typed);
	}
});

void test('the trust status is read defensively', () => {
	assert.deepEqual(
		parseTrustStatus({ phone_verified: true, agreement_accepted: 'yes', completed_stays: 3 }),
		{
			phoneVerified: true,
			agreementAccepted: false,
			currentAgreementVersion: '',
			idVerified: false,
			completedStays: 3
		}
	);
	assert.equal(parseTrustStatus(null).phoneVerified, false);
});

void test('the basics page keeps where the guest was going', () => {
	assert.equal(
		basicsPath('/checkout?listing=a&start=b'),
		'/verify/basics?next=%2Fcheckout%3Flisting%3Da%26start%3Db'
	);
});

void test('the agreement version matches the server', () => {
	// Must equal trust.AgreementVersion in the server (internal/trust/policy.go).
	assert.equal(AGREEMENT_VERSION, 'guest-agreement-2026-11-30');
	assert.ok(AGREEMENT_SECTIONS.length > 0);
});
