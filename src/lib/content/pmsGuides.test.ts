import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guideFor, PMS_GUIDES, PROBLEMS } from './pmsGuides.ts';
import { PMS_PROVIDERS } from './pmsProviders.ts';

const OFFICIAL_HOSTS: Readonly<Record<string, readonly string[]>> = {
	hostaway: ['api.hostaway.com'],
	lodgify: ['docs.lodgify.com'],
	hospitable: ['help.hospitable.com'],
	ownerrez: ['api.ownerrez.com']
};

void test('every guide belongs to a known system and links only to that system’s own site', () => {
	for (const guide of PMS_GUIDES) {
		assert.ok(guideFor(guide.id), guide.id);
		assert.ok(guide.docs.length > 0, guide.id);
		for (const link of guide.docs) {
			const url = new URL(link.href);
			assert.equal(url.protocol, 'https:', link.href);
			assert.ok(OFFICIAL_HOSTS[guide.id]?.includes(url.host), link.href);
		}
	}
});

void test('there is no guide for Guesty or for systems we do not list', () => {
	assert.equal(guideFor('guesty'), null);
	assert.equal(guideFor('airbnb'), null);
	assert.equal(guideFor(''), null);
});

void test('sign in systems and key systems both get a guide', () => {
	const withGuide = PMS_PROVIDERS.filter((provider) => guideFor(provider.id));
	assert.ok(withGuide.some((provider) => provider.signIn));
	assert.ok(withGuide.some((provider) => provider.connection));
});

void test('each problem quotes the message hosts actually see, as a sentence', () => {
	for (const problem of PROBLEMS) {
		assert.match(problem.shown, /^[A-Z].*[.]$/);
		assert.ok(problem.fix.length > 0);
	}
	const shown = PROBLEMS.map((problem) => problem.shown);
	assert.ok(shown.includes('That system refused those details, check them and try again.'));
	assert.ok(shown.includes('That sign in ran out, connect again.'));
});
