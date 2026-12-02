import assert from 'node:assert/strict';
import { test } from 'node:test';
import { captureSteps, nextOpenStep, openingCaptureStep, stepBefore } from './steps.ts';
import type { IdSession } from './types.ts';

const fresh: IdSession = {
	id: 'check',
	state: 'awaiting_document',
	documentType: null,
	expiresAt: '',
	assurance: '',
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

void test('each decision and each photo is its own step', () => {
	assert.deepEqual(captureSteps(true, ['front', 'back']), [
		'kind',
		'issuer',
		'front',
		'back',
		'review'
	]);
	assert.deepEqual(captureSteps(false, ['passport']), ['kind', 'passport', 'review']);
});

void test('after a photo comes the next missing one, then the review', () => {
	assert.equal(nextOpenStep(['front', 'back'], ['front']), 'back');
	assert.equal(nextOpenStep(['front', 'back'], ['front', 'back']), 'review');
});

void test('a resumed check asks the issuing state again before any photo', () => {
	assert.equal(openingCaptureStep(fresh, ['front', 'back']), 'kind');
	assert.equal(
		openingCaptureStep({ ...fresh, documentType: 'drivers_license' }, ['front', 'back']),
		'issuer'
	);
	assert.equal(
		openingCaptureStep({ ...fresh, documentType: 'passport' }, ['passport']),
		'passport'
	);
});

void test('back never returns to the ID choice once a photo has fixed it', () => {
	const steps = captureSteps(true, ['front']);
	assert.equal(stepBefore(steps, 'front', true), 'issuer');
	assert.equal(stepBefore(steps, 'issuer', true), null);
	assert.equal(stepBefore(steps, 'issuer', false), 'kind');
	assert.equal(stepBefore(steps, 'kind', false), null);
});
