import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backdropDrift } from './parallax.ts';

void test('the backdrop stays put at the top of the page', () => {
	assert.equal(backdropDrift(0, 300), 0);
});

void test('the backdrop moves at half the scroll speed', () => {
	assert.equal(backdropDrift(100, 300), 50);
});

void test('rubber-band scrolling above the page does not move the backdrop', () => {
	assert.equal(backdropDrift(-80, 300), 0);
});

void test('the backdrop stops once it has scrolled out of view', () => {
	assert.equal(backdropDrift(2000, 300), 150);
});
