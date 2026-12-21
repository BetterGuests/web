import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agentGuide, agentPrompt } from './pmsAgentPrompt.ts';
import { canConnect, importable, IMPORTABLE_PROVIDERS, PMS_PROVIDERS } from './pmsProviders.ts';

const ORIGIN = 'https://betterguests.com';

function named(id: string) {
	const found = PMS_PROVIDERS.find((system) => system.id === id);
	assert.ok(found);
	return found;
}

void test('a key provider prompt names the fields, the steps and the connect page', () => {
	const prompt = agentPrompt(named('hostaway'), ORIGIN);
	assert.match(prompt, /Account ID and API key/);
	assert.match(prompt, /Hostaway API/);
	assert.match(prompt, /https:\/\/betterguests\.com\/onboarding\/step-2-import/);
});

void test('a sign in provider prompt hands the sign in to the host', () => {
	const prompt = agentPrompt(named('ownerrez'), ORIGIN);
	assert.match(prompt, /Continue to OwnerRez/);
	assert.match(prompt, /I will sign in there/);
});

void test('the Hospitable prompt asks for a personal access token with read access', () => {
	const prompt = agentPrompt(named('hospitable'), ORIGIN);
	assert.match(prompt, /Personal access token/);
	assert.match(prompt, /API access/);
	assert.match(prompt, /Read access/);
	assert.doesNotMatch(prompt, /Continue to Hospitable/);
});

void test('every prompt keeps the credentials out of chat and leaves payment to the host', () => {
	for (const provider of [null, ...PMS_PROVIDERS]) {
		const prompt = agentPrompt(provider, ORIGIN);
		assert.match(prompt, /Never paste them into this chat/);
		assert.match(prompt, /Do not publish a listing, add a card, pay/);
	}
});

void test('the generic prompt lists every importable system and points at the guide', () => {
	const prompt = agentPrompt(null, ORIGIN);
	for (const { name } of IMPORTABLE_PROVIDERS) assert.ok(prompt.includes(name));
	assert.match(prompt, /betterguests\.com\/agents\.md/);
});

void test('the guide has a section for every importable system', () => {
	const guide = agentGuide(ORIGIN);
	for (const { name } of IMPORTABLE_PROVIDERS) assert.ok(guide.includes(`## ${name}`));
});

void test('Guesty is listed but not offered while the server does not import from it', () => {
	const guesty = named('guesty');
	assert.equal(importable(guesty), false);
	assert.equal(canConnect(guesty, ['guesty']), false);
	assert.ok(!agentPrompt(null, ORIGIN).includes('Guesty'));
	assert.ok(!agentGuide(ORIGIN).includes('Guesty'));
});
