import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STICKERS, previewText, stickerNamed } from './stickers.ts';

void test('the picker offers exactly the stickers the server accepts', () => {
	assert.deepEqual(STICKERS.map((sticker) => sticker.name).sort(), [
		'hat_tip',
		'joy',
		'jump',
		'laugh',
		'point',
		'shrug',
		'wave',
		'worry'
	]);
	assert.equal(stickerNamed('hat_tip')?.motion, 'hatTip');
	assert.equal(stickerNamed('surf'), undefined);
});

void test('a message without words is described by what it carries', () => {
	assert.equal(previewText({ body: 'Hi', imageUrl: 'a' }), 'Hi');
	assert.equal(previewText({ body: '', imageUrl: 'a' }), 'Photo');
	assert.equal(previewText({ body: '', sticker: 'wave' }), 'Sticker');
	assert.equal(previewText({ body: '' }), '');
});
