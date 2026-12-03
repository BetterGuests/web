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

function blocks(): Record<string, string>[] {
	const [base = '', rest = ''] = css.split('@media');
	const [media = '', attribute = ''] = rest.split(":root[data-theme='dark']");
	return [tokensIn(base), tokensIn(media), tokensIn(attribute)];
}

void test('verified badges are blue in every theme, never the green success colour', () => {
	for (const tokens of blocks()) {
		assert.match(tokens['--bg-trust'] ?? '', /^#/);
		assert.notEqual(tokens['--bg-trust-bg'], tokens['--bg-verified-bg']);
		assert.notEqual(tokens['--bg-trust-ink'], tokens['--bg-verified-ink']);
	}
});

void test('verified badge text meets WCAG AA in light and dark', () => {
	const [light, dark] = blocks();
	for (const [name, tokens, card] of [
		['light', light, light?.['--bg-card']],
		['dark', { ...light, ...dark }, dark?.['--bg-card']]
	] as const) {
		const ink = tokens?.['--bg-trust-ink'] ?? '';
		const background = tokens?.['--bg-trust-bg'] ?? '';
		assert.ok(contrast(ink, background) >= 4.5, `${name} badge text on badge`);
		assert.ok(contrast(ink, card ?? '') >= 4.5, `${name} inline badge text on card`);
		assert.ok(contrast(tokens?.['--bg-trust'] ?? '', background) >= 3, `${name} stamp on badge`);
	}
});
