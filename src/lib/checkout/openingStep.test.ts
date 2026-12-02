import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openingStep, photosStep } from './openingStep.ts';

void test('checkout starts at the checklist, never at the photos', () => {
	assert.equal(openingStep('open', true), 'items');
	assert.equal(openingStep('open', false), 'items');
});

void test('after check out, a guest with photos to send lands on the photo offer', () => {
	assert.equal(openingStep('done', true), 'offer');
	assert.equal(openingStep('done', false), 'review');
});

void test('before the checkout window opens nothing is offered', () => {
	assert.equal(openingStep('not_yet', true), 'locked');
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
