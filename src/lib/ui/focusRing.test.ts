import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isKeyboardNavigation } from './focusRing.ts';

void describe('isKeyboardNavigation', () => {
	void it('counts Tab, even from a text field', () => {
		assert.equal(isKeyboardNavigation('Tab', true), true);
	});

	void it('counts arrow keys outside a text field', () => {
		assert.equal(isKeyboardNavigation('ArrowDown', false), true);
	});

	void it('ignores arrow keys that only move a text cursor', () => {
		assert.equal(isKeyboardNavigation('ArrowLeft', true), false);
	});

	void it('ignores the keys that open or dismiss an overlay', () => {
		for (const key of ['Escape', 'Enter', ' ']) {
			assert.equal(isKeyboardNavigation(key, false), false);
		}
	});
});
