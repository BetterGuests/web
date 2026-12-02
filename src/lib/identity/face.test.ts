import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOCUMENT_ONLY_VERSION, FACE_VERSION, disclosureFor } from './disclosure.ts';
import { DOCUMENT_ONLY, faceSummary, parseFaceMatch, requirementsFrom } from './face.ts';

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

void test('the selfie release promises erasure at the decision, adults only, and never the six states', () => {
	const words = JSON.stringify(disclosureFor(FACE_VERSION));
	assert.doesNotMatch(words, /3 years/);
	assert.match(words, /until a team member decides your check; then we erase them/);
	assert.match(words, /only to adults who live in, and are now in/);
	assert.match(words, /Colorado, Illinois, Maryland, Oregon, Texas or Washington/);
	assert.match(words, /signed electronically/);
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

void test('the state question appears only when the server asks for it', () => {
	assert.equal(DOCUMENT_ONLY.askState, false);
	assert.equal(requirementsFrom({ policy_version: DOCUMENT_ONLY_VERSION }).askState, false);
	assert.equal(requirementsFrom({ ask_state: true }).askState, true);
});

void test('a selfie is offered only when the server names its terms', () => {
	assert.equal(requirementsFrom({ policy_version: DOCUMENT_ONLY_VERSION }).selfiePolicyVersion, '');
	const offered = requirementsFrom({
		policy_version: DOCUMENT_ONLY_VERSION,
		selfie_policy_version: FACE_VERSION
	});
	assert.equal(offered.selfiePolicyVersion, FACE_VERSION);
});
