import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { canConnect, PMS_PROVIDERS } from '../content/pmsProviders.ts';
import { takePmsReturn } from './pmsReturn.ts';

const TEMPLATES = ['../../app.html', '../../error.html'];
const ORIGIN = 'https://example.test';

function visit(template: string, address: string) {
	const source = readFileSync(new URL(template, import.meta.url), 'utf8');
	const scrubber = [...source.matchAll(/<script>([\s\S]*?)<\/script>/g)]
		.map((match) => match[1])
		.find((code) => code?.includes('bg.pms-return'));
	assert.ok(scrubber, `${template} has no sign in scrubber`);
	const googleTag = source.indexOf('googletagmanager.com');
	assert.ok(googleTag === -1 || source.indexOf('bg.pms-return') < googleTag);
	const saved = new Map<string, string>();
	const location = { href: `${ORIGIN}${address}` };
	runInNewContext(scrubber, {
		URL,
		location,
		history: {
			state: null,
			replaceState: (_state: unknown, _title: string, next: string) => {
				location.href = new URL(next, location.href).href;
			}
		},
		sessionStorage: { setItem: (key: string, value: string) => saved.set(key, value) }
	});
	const storage = {
		getItem: (key: string) => saved.get(key) ?? null,
		removeItem: (key: string) => {
			saved.delete(key);
		}
	};
	return { href: location.href, storage };
}

for (const template of TEMPLATES) {
	void test(`${template} hides the sign in code before the tracker loads`, () => {
		const { href, storage } = visit(template, '/hosting/connect/example?code=tc_1&state=abc');
		assert.equal(href, `${ORIGIN}/hosting/connect/example`);
		assert.deepEqual(takePmsReturn(storage, '/hosting/connect/example'), {
			code: 'tc_1',
			state: 'abc'
		});
		assert.equal(takePmsReturn(storage, '/hosting/connect/example'), null);
	});

	void test(`${template} leaves a code on any other page alone`, () => {
		const { href } = visit(template, '/map?code=1');
		assert.equal(href, `${ORIGIN}/map?code=1`);
	});
}

void test('a code saved for one system is not used for another', () => {
	const { storage } = visit('../../app.html', '/hosting/connect/example?code=1&state=2');
	assert.equal(takePmsReturn(storage, '/hosting/connect/hospitable'), null);
});

void test('sign in systems are offered only once the server has their keys', () => {
	const offered = (ready: string[]) =>
		PMS_PROVIDERS.filter((system) => canConnect(system, ready)).map(({ id }) => id);
	assert.deepEqual(offered([]), ['hospitable']);
	const system = { id: 'example', name: 'Example', art: '', fill: '', signIn: true };
	assert.equal(canConnect(system, []), false);
	assert.equal(canConnect(system, ['example']), true);
});
