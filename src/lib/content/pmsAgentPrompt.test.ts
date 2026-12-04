import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agentGuide, agentPrompt } from './pmsAgentPrompt.ts';
import { PMS_PROVIDERS } from './pmsProviders.ts';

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
	const prompt = agentPrompt(named('hospitable'), ORIGIN);
	assert.match(prompt, /Continue to Hospitable/);
	assert.match(prompt, /I will sign in there/);
});

void test('every prompt keeps the credentials out of chat and leaves payment to the host', () => {
	for (const provider of [null, ...PMS_PROVIDERS]) {
		const prompt = agentPrompt(provider, ORIGIN);
		assert.match(prompt, /Never paste them into this chat/);
		assert.match(prompt, /Do not publish a listing, add a card, pay/);
	}
});

void test('the generic prompt lists every supported system and points at the guide', () => {
	const prompt = agentPrompt(null, ORIGIN);
	for (const { name } of PMS_PROVIDERS) assert.ok(prompt.includes(name));
	assert.match(prompt, /betterguests\.com\/agents\.md/);
});

void test('the guide has a section for every system', () => {
	const guide = agentGuide(ORIGIN);
	for (const { name } of PMS_PROVIDERS) assert.ok(guide.includes(`## ${name}`));
});
