import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { guideFor, PMS_GUIDES, PROBLEMS } from './pmsGuides.ts';
import { PMS_PROVIDERS } from './pmsProviders.ts';

const OFFICIAL_HOSTS: Readonly<Record<string, readonly string[]>> = {
	hospitable: ['help.hospitable.com']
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

void test('there is no guide for a system without a checkout page or one we do not list', () => {
	for (const id of ['guesty', 'hostaway', 'lodgify']) assert.equal(guideFor(id), null);
	assert.equal(guideFor('airbnb'), null);
	assert.equal(guideFor(''), null);
});

void test('key systems get a guide', () => {
	const withGuide = PMS_PROVIDERS.filter((provider) => guideFor(provider.id));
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

void test('the Hospitable guide walks through getting a token with a picture for each step', () => {
	const found = guideFor('hospitable');
	assert.ok(found);
	const { provider, guide } = found;
	const { connection } = provider;
	assert.ok(connection);
	assert.equal(connection.secretLabel, 'Personal access token');
	assert.equal(connection.kept, true);
	assert.ok(!guide.before.join(' ').includes('no key to copy'));
	const shots = guide.walkthrough ?? [];
	assert.ok(shots.length >= 5);
	assert.ok(shots.every((shot) => !/log in|sign in/i.test(shot.text)));
	for (const shot of shots) {
		assert.match(shot.picture, /^\/help\/hospitable\/[a-z0-9-]+\.(svg|webp)$/);
		const file = new URL(`../../../static${shot.picture}`, import.meta.url);
		assert.ok(existsSync(file), shot.picture);
		if (shot.picture.endsWith('.svg')) {
			const drawing = readFileSync(file, 'utf8');
			assert.match(drawing, /^<svg /);
			assert.doesNotMatch(drawing, /<script|href=|<image/i);
		}
		assert.ok(shot.alt.length > 20, shot.picture);
		assert.match(shot.text, /^[A-Z].*[.]$/);
	}
	assert.ok(shots.some((shot) => shot.text.includes('Personal access token')));
	assert.match(guide.afterwards, /no one at Better Guests can read it/);
});

void test('a guide that keeps a token says how to remove it', () => {
	for (const provider of PMS_PROVIDERS) {
		const found = guideFor(provider.id);
		if (!found) continue;
		if (provider.connection?.kept) assert.match(found.guide.afterwards, /Remove it/);
		else assert.match(found.guide.afterwards, /not (saved|keep)|does not keep/);
	}
});
