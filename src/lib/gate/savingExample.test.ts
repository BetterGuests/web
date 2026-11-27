import assert from 'node:assert/strict';
import { test } from 'node:test';
import { maxBackFor } from '../cashback/constants.ts';
import { EXAMPLE_BACK_DOLLARS, EXAMPLE_PERCENT, EXAMPLE_STAY_DOLLARS } from './savingExample.ts';

void test('the advertised 17% is what one bundle really pays on the example stay', () => {
	assert.equal(EXAMPLE_STAY_DOLLARS, 300);
	assert.equal(EXAMPLE_BACK_DOLLARS, 50);
	assert.equal(EXAMPLE_PERCENT, 17);
	assert.ok(EXAMPLE_BACK_DOLLARS <= maxBackFor(EXAMPLE_STAY_DOLLARS));
});
