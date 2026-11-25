import assert from 'node:assert/strict';
import test from 'node:test';
import {
	fittedSize,
	nightlyCents,
	photoChoiceProblem,
	priceInput,
	publishBlocker
} from './listingMedia.ts';

void test('a nightly price is read as whole cents', () => {
	assert.equal(nightlyCents('125'), 12500);
	assert.equal(nightlyCents(' $1,250.50 '), 125050);
	assert.equal(nightlyCents('1.15'), 115);
});

void test('prices outside the server limits or not a number are refused', () => {
	for (const input of ['', '0', '0.99', '100000.01', 'ten', '-5', '1.234', '1e3']) {
		assert.equal(nightlyCents(input), null, input);
	}
});

void test('a saved price is shown the way a host would type it', () => {
	assert.equal(priceInput(0), '');
	assert.equal(priceInput(12500), '125');
	assert.equal(priceInput(12550), '125.50');
});

void test('only web friendly photo types are accepted', () => {
	assert.equal(photoChoiceProblem('image/jpeg', 10), '');
	assert.notEqual(photoChoiceProblem('image/heic', 10), '');
	assert.notEqual(photoChoiceProblem('image/png', 0), '');
});

void test('large photos are scaled down and small ones are left alone', () => {
	assert.deepEqual(fittedSize(5120, 2560), { width: 2560, height: 1280 });
	assert.deepEqual(fittedSize(800, 600), { width: 800, height: 600 });
});

void test('publishing says exactly what is missing', () => {
	assert.match(publishBlocker({ nightlyCents: 0, photos: [] }), /photo and a nightly price/);
	assert.match(publishBlocker({ nightlyCents: 0, photos: [1] }), /nightly price/);
	assert.match(publishBlocker({ nightlyCents: 100, photos: [] }), /photo/);
	assert.equal(publishBlocker({ nightlyCents: 100, photos: [1] }), '');
});
