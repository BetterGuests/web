import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openingStep } from './openingStep.ts';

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
