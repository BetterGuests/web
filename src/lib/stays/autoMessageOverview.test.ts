import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AutoMessage, AutoMessageOverview } from '../api/autoMessages.ts';
import { overviewAfter, withSaved, withoutMessage } from './autoMessageOverview.ts';

function message(id: string, name = 'Welcome'): AutoMessage {
	return { id, name, trigger: 'check_in_day', body: 'Hi', private: true, enabled: true };
}

function overview(...messages: AutoMessage[]): AutoMessageOverview {
	return { listingTitle: 'Cabin', messages, suggestions: [message('')] };
}

const offline = () => Promise.reject(new Error('offline'));
const ids = (found: AutoMessageOverview) => found.messages.map((entry) => entry.id);

void test('a saved new message shows even when the reload fails', async () => {
	const found = await overviewAfter(overview(), withSaved(message('a')), offline);
	assert.deepEqual(ids(found), ['a']);
	assert.deepEqual(found.suggestions, []);
});

void test('a stale reload cannot drop or revert a saved message', async () => {
	const stale = () => Promise.resolve(overview(message('a', 'Old')));
	const found = await overviewAfter(overview(), withSaved(message('a', 'New')), stale);
	assert.deepEqual(
		found.messages.map((entry) => entry.name),
		['New']
	);
});

void test('a deleted message stays gone when the reload fails or is stale', async () => {
	const before = overview(message('a'), message('b'));
	assert.deepEqual(ids(await overviewAfter(before, withoutMessage('a'), offline)), ['b']);
	const stale = () => Promise.resolve(before);
	assert.deepEqual(ids(await overviewAfter(before, withoutMessage('a'), stale)), ['b']);
});
