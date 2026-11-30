import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOCUMENT_ONLY_VERSION, FACE_VERSION, disclosureFor } from './disclosure.ts';
import { faceSummary, parseFaceMatch } from './face.ts';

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
