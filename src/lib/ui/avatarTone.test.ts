import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AVATAR_TONES, avatarTone } from './avatarTone.ts';

const WHITE_TEXT_MIN_CONTRAST = 4.5;

function contrastWithWhite(hex: string): number {
	const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
		const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
		return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
	});
	return 1.05 / (0.2126 * red + 0.7152 * green + 0.0722 * blue + 0.05);
}

void test('a person keeps the same colour however their name is typed', () => {
	assert.equal(avatarTone('Jason'), avatarTone('  jason '));
});

void test('first name, short name and full name share one colour', () => {
	assert.equal(avatarTone('Jason C.'), avatarTone('Jason'));
	assert.equal(avatarTone('Jason  Coawette'), avatarTone('Jason'));
});

void test('different names spread across the colours', () => {
	const names = ['Jason', 'Maya', 'Angela', 'Konner', 'David', 'Priya', 'Luis', 'Noor'];
	assert.ok(new Set(names.map(avatarTone)).size >= 4);
});

void test('a missing name still gets a colour', () => {
	assert.ok((AVATAR_TONES as readonly string[]).includes(avatarTone('')));
});

void test('white initials are readable on every colour', () => {
	for (const tone of AVATAR_TONES) {
		assert.ok(contrastWithWhite(tone) >= WHITE_TEXT_MIN_CONTRAST, tone);
	}
});
