import assert from 'node:assert/strict';
import { test } from 'node:test';
import { iconMotion } from '#lib/stays/iconMotion.ts';

void test('every tile draws in before anything is picked', () => {
	assert.equal(iconMotion('condo', null), 'enter');
});

void test('picking a tile animates that tile and no other', () => {
	assert.equal(iconMotion('condo', 'condo'), 'pick');
	assert.equal(iconMotion('apartment', 'condo'), 'still');
});
