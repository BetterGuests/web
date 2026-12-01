import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOCUMENT_ONLY_VERSION, FACE_VERSION, disclosureFor } from './disclosure.ts';
import { faceOffered, faceSummary, parseFaceMatch, requirementsFrom } from './face.ts';

void test('an unknown policy version has no consent screen', () => {
	assert.equal(disclosureFor('native-id-2099-01-01'), null);
	assert.equal(disclosureFor('toString'), null);
});

void test('only the face version asks for a selfie and a biometric release', () => {
	const words = (version: string) => JSON.stringify(disclosureFor(version));
	assert.match(words(FACE_VERSION), /biometric/);
	assert.doesNotMatch(words(FACE_VERSION), /we don’t ask for a selfie/);
	assert.doesNotMatch(words(DOCUMENT_ONLY_VERSION), /biometric/);
	assert.match(words(DOCUMENT_ONLY_VERSION), /we don’t ask for a selfie/);
});

void test('a missing or unknown comparison shows nothing', () => {
	assert.equal(parseFaceMatch(undefined), null);
	assert.equal(parseFaceMatch({ status: 'passed', score: 1 }), null);
});

void test('a score is shown only when the faces were compared', () => {
	const failed = parseFaceMatch({ status: 'no_face_in_selfie', score: 0.9 });
	assert.equal(failed?.score, null);
	const compared = parseFaceMatch({
		status: 'compared',
		score: 0.514,
		suggested_threshold: 0.363,
		several_faces_in_selfie: true
	});
	assert.ok(compared);
	const text = faceSummary(compared).join(' ');
	assert.match(text, /0\.514/);
	assert.match(text, /More than one face/);
	assert.doesNotMatch(text, /pass|match|verified/i);
});

const OFFERED = {
	policyVersion: DOCUMENT_ONLY_VERSION,
	selfieRequired: false,
	faceAvailable: true,
	facePolicyVersion: FACE_VERSION,
	faceExcludedRegions: ['CO', 'IL', 'MD', 'TX', 'WA']
};

void test('the selfie is offered only with both answers in allowed states', () => {
	assert.equal(faceOffered(OFFERED, 'MO', 'MO'), true);
	for (const [residence, current] of [
		['IL', 'MO'],
		['MO', 'IL'],
		['TX', 'TX'],
		['WA', 'OR'],
		['CO', 'KS'],
		['MD', 'VA'],
		['XX', 'MO'],
		['', 'MO'],
		['MO', '']
	] as [string, string][]) {
		assert.equal(faceOffered(OFFERED, residence, current), false, `${residence}/${current}`);
	}
	assert.equal(faceOffered({ ...OFFERED, faceAvailable: false }, 'MO', 'MO'), false);
});

void test('the server announces the optional selfie without requiring it', () => {
	const parsed = requirementsFrom({
		policy_version: DOCUMENT_ONLY_VERSION,
		selfie_required: false,
		face_available: true,
		face_policy_version: FACE_VERSION,
		face_excluded_regions: ['CO', 'IL', 'MD', 'TX', 'WA', 7]
	});
	assert.deepEqual(parsed, OFFERED);
	assert.equal(requirementsFrom({ policy_version: DOCUMENT_ONLY_VERSION }).faceAvailable, false);
});

void test('the selfie terms say it is optional, where it is not offered, and when results are erased', () => {
	const text = JSON.stringify(disclosureFor(FACE_VERSION));
	assert.match(text, /optional/i);
	assert.match(text, /Colorado, Illinois, Maryland, Oregon, Texas or Washington/);
	assert.match(text, /until a team member decides your check, then erased/);
	assert.doesNotMatch(text, /3 years after the check started/);
});

void test('the biometric policy is public and covers what BIPA 15(a) asks for', async () => {
	const { pages } = await import('#lib/content/legal.ts');
	const policy = JSON.stringify(pages['biometric-policy']);
	assert.ok(pages['biometric-policy']?.legal, 'public legal page');
	assert.match(policy, /Retention and destruction schedule/);
	assert.match(policy, /never later than 3 years/);
	assert.match(policy, /sell, lease, trade or otherwise profit/);
	assert.match(policy, /Colorado, Illinois, Maryland, Oregon, Texas or Washington/);
});

void test('the selfie consent is a written release signed electronically', () => {
	const label = disclosureFor(FACE_VERSION)?.consentLabel ?? '';
	assert.match(label, /written consent/);
	assert.match(label, /sign electronically/);
	assert.match(JSON.stringify(disclosureFor(FACE_VERSION)), /Oregon/);
	assert.match(JSON.stringify(disclosureFor(FACE_VERSION)), /adults/);
});
