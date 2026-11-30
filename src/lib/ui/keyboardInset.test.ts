import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keyboardInset } from './keyboardInset.ts';

void test('nothing is covered with no keyboard', () => {
	assert.equal(keyboardInset(812, { height: 812, offsetTop: 0 }), 0);
});

void test('the inset is the height the keyboard covers', () => {
	assert.equal(keyboardInset(812, { height: 476, offsetTop: 0 }), 336);
});

void test('the inset shrinks by however far the browser already panned', () => {
	assert.equal(keyboardInset(812, { height: 476, offsetTop: 336 }), 0);
});

void test('a collapsing toolbar never gives a negative inset', () => {
	assert.equal(keyboardInset(750, { height: 812, offsetTop: 0 }), 0);
});
