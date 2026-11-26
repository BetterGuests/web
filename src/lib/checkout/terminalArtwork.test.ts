import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseHexColor, repaintSlotStub } from './terminalArtwork.ts';

const STUB = [241, 128, 55, 255];
const WOOD_EDGE = [169, 117, 74, 255];

void test('parseHexColor reads a CSS hex colour', () => {
	assert.deepEqual(parseHexColor(' #2a49b8'), [42, 73, 184]);
	assert.equal(parseHexColor('rgb(1, 2, 3)'), null);
});

void test('an empty slot paints the orange stub dark', () => {
	const pixels = new Uint8ClampedArray(STUB);
	repaintSlotStub(pixels, null);
	assert.ok((pixels[0] ?? 255) < 40 && (pixels[1] ?? 255) < 40);
});

void test('a tinted slot takes the card colour', () => {
	const pixels = new Uint8ClampedArray(STUB);
	repaintSlotStub(pixels, [42, 73, 184]);
	assert.ok((pixels[2] ?? 0) > (pixels[0] ?? 0));
});

void test('the wood edge beside the slot is left alone', () => {
	const pixels = new Uint8ClampedArray(WOOD_EDGE);
	repaintSlotStub(pixels, null);
	assert.deepEqual([...pixels], WOOD_EDGE);
});
