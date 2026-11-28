import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const TEMPLATES = ['../../app.html', '../../error.html'];
const ORIGIN = 'https://example.test';
const TRACKER = 'cdn.visitors.now/v.js';

function templateOf(path: string): string {
	return readFileSync(new URL(path, import.meta.url), 'utf8');
}

function scrubberOf(path: string): string {
	const inline = [...templateOf(path).matchAll(/<script>([\s\S]*?)<\/script>/g)];
	const found = inline.map((match) => match[1]).find((code) => code?.includes('client_secret'));
	assert.ok(found, `${path} has no scrubber`);
	return found;
}

function visit(path: string, address: string) {
	const location = { href: `${ORIGIN}${address}` };
	runInNewContext(scrubberOf(path), {
		URL,
		location,
		history: {
			state: null,
			replaceState: (_state: unknown, _title: string, next: string) => {
				location.href = new URL(next, location.href).href;
			}
		}
	});
	return location.href;
}

for (const path of TEMPLATES) {
	void test(`${path} removes secrets before the tracker loads`, () => {
		const template = templateOf(path);
		assert.ok(template.indexOf('client_secret') < template.indexOf(TRACKER));
		const href = visit(
			path,
			'/book/b1?payment_intent=pi_1&payment_intent_client_secret=pi_1_secret_x&setup_intent_client_secret=seti_secret_y&redirect_status=succeeded#top'
		);
		assert.equal(href, `${ORIGIN}/book/b1?payment_intent=pi_1&redirect_status=succeeded#top`);
	});

	void test(`${path} leaves other addresses alone`, () => {
		const href = visit(path, '/map?where=Mesa%20AZ');
		assert.equal(href, `${ORIGIN}/map?where=Mesa%20AZ`);
	});

	void test(`${path} keeps cookie tracking off`, () => {
		assert.ok(!templateOf(path).includes('data-persist'));
	});
}
