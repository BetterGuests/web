import assert from 'node:assert/strict';
import test from 'node:test';
import { toolFromPath } from './listingTools.ts';

void test('an editor link names the listing and the tool to open', () => {
	assert.deepEqual(toolFromPath('/hosting/listings/abc/arrival'), {
		listingId: 'abc',
		tool: 'arrival'
	});
});

void test('pages that stay full screen are not editor links', () => {
	assert.equal(toolFromPath('/hosting/listings/abc'), null);
	assert.equal(toolFromPath('/hosting/listings/abc/publish'), null);
	assert.equal(toolFromPath('/stays/abc'), null);
});
