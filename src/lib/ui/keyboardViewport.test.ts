import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isTypingTarget, keyboardIsOpen } from './keyboardViewport.ts';

void test('a focused field with a much shorter visible area means the keyboard is up', () => {
	assert.equal(keyboardIsOpen(812, { height: 476, scale: 1 }, true), true);
});

void test('a collapsing browser toolbar is not a keyboard', () => {
	assert.equal(keyboardIsOpen(812, { height: 730, scale: 1 }, true), false);
});

void test('nothing focused means no keyboard even mid-dismiss', () => {
	assert.equal(keyboardIsOpen(812, { height: 476, scale: 1 }, false), false);
});

void test('a pinch zoom is not a keyboard', () => {
	assert.equal(keyboardIsOpen(812, { height: 406, scale: 2 }, true), false);
});

void test('text fields, editors and payment frames bring up a keyboard', () => {
	assert.equal(isTypingTarget({ tagName: 'TEXTAREA' }), true);
	assert.equal(isTypingTarget({ tagName: 'INPUT', type: 'email' }), true);
	assert.equal(isTypingTarget({ tagName: 'DIV', isContentEditable: true }), true);
	assert.equal(isTypingTarget({ tagName: 'IFRAME' }), true);
});

void test('toggles and buttons do not bring up a keyboard', () => {
	assert.equal(isTypingTarget({ tagName: 'INPUT', type: 'checkbox' }), false);
	assert.equal(isTypingTarget({ tagName: 'BUTTON' }), false);
	assert.equal(isTypingTarget(null), false);
});
