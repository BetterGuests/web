import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstSavedGuide } from './autoMessageCoverage.ts';

void test('the preview uses the first guide the host actually saved', () => {
	const guides = [null, { saved: false }, { saved: true, id: 'x' }, { saved: true, id: 'y' }];
	assert.equal(firstSavedGuide(guides)?.saved, true);
	assert.equal((firstSavedGuide(guides) as { id?: string }).id, 'x');
	assert.equal(firstSavedGuide([null, { saved: false }]), null);
});
