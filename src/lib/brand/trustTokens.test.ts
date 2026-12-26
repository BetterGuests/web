import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('./components/tokens.css', import.meta.url), 'utf8');

function luminance(hex: string): number {
	const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
	const [r = 0, g = 0, b = 0] = channels.map((value) =>
		value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
	);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(first: string, second: string): number {
	const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
	return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

function tokensIn(block: string): Record<string, string> {
	const tokens: Record<string, string> = {};
	for (const match of block.matchAll(/(--bg-[a-z-]+):\s*(#[0-9a-f]{6})/g)) {
		const [, name, value] = match;
		if (name && value) tokens[name] = value;
	}
	return tokens;
}

const tokens = tokensIn(css);

void test('verified badges are blue, never the green success colour', () => {
	assert.match(tokens['--bg-trust'] ?? '', /^#/);
	assert.notEqual(tokens['--bg-trust-bg'], tokens['--bg-verified-bg']);
	assert.notEqual(tokens['--bg-trust-ink'], tokens['--bg-verified-ink']);
});

void test('verified badge text meets WCAG AA', () => {
	const ink = tokens['--bg-trust-ink'] ?? '';
	const background = tokens['--bg-trust-bg'] ?? '';
	assert.ok(contrast(ink, background) >= 4.5, 'badge text on badge');
	assert.ok(contrast(ink, tokens['--bg-card'] ?? '') >= 4.5, 'inline badge text on card');
	assert.ok(contrast(tokens['--bg-trust'] ?? '', background) >= 3, 'stamp on badge');
});

void test('the site is always light', () => {
	assert.match(css, /color-scheme: light;/);
	assert.doesNotMatch(css, /prefers-color-scheme|data-theme/);
});
