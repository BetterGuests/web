import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openingStep } from './openingStep.ts';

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
