import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openingStep, photosStep } from './openingStep.ts';

void test('checkout starts at the checklist before any photo is sent', () => {
	assert.equal(openingStep('open', 0), 'items');
});

void test('coming back after sending photos skips the photo flow', () => {
	assert.equal(openingStep('open', 1), 'leave');
});

void test('the checkout window still decides when photos have been sent', () => {
	assert.equal(openingStep('not_yet', 3), 'locked');
	assert.equal(openingStep('done', 3), 'review');
});

void test('cash back photos opens the camera tips while photos can still earn', () => {
	assert.equal(photosStep({ toSend: 4, canEarn: true, verified: true }), 'coach');
});

void test('cash back photos asks an unverified guest to verify first', () => {
	assert.equal(photosStep({ toSend: 4, canEarn: false, verified: false }), 'offer');
});

void test('cash back photos shows what was sent when nothing is left or the window is shut', () => {
	assert.equal(photosStep({ toSend: 0, canEarn: true, verified: true }), 'sent');
	assert.equal(photosStep({ toSend: 4, canEarn: false, verified: true }), 'sent');
});
