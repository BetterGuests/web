import assert from 'node:assert/strict';
import test from 'node:test';
import {
	fittedSize,
	nightlyCents,
	photoChoiceProblem,
	priceInput,
	photoRequirement,
	publishBlocker,
	isRefusedPhoto,
	refusedPhotoNotice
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
	const five = [1, 2, 3, 4, 5];
	assert.match(publishBlocker({ nightlyCents: 0, photos: [] }), /5 photos and a nightly price/);
	assert.match(publishBlocker({ nightlyCents: 0, photos: five }), /nightly price/);
	assert.match(publishBlocker({ nightlyCents: 100, photos: [1, 2, 3, 4] }), /at least 5 photos/);
	assert.equal(publishBlocker({ nightlyCents: 100, photos: five }), '');
});

void test('the photo requirement counts what is still needed', () => {
	assert.equal(photoRequirement(0), 'We require at least 5 photos. Add 5 to continue.');
	assert.equal(photoRequirement(1), 'We require at least 5 photos. You have 1, add 4 more.');
	assert.equal(photoRequirement(5), 'You have 5 photos.');
	assert.equal(photoRequirement(12), 'You have 12 photos.');
});

void test('one refused photo does not stop the rest, other failures do', () => {
	assert.ok(isRefusedPhoto({ status: 422 }));
	assert.ok(!isRefusedPhoto({ status: 503 }));
	assert.ok(!isRefusedPhoto(null));
});

void test('a refusal names the file and the reason', () => {
	assert.equal(
		refusedPhotoNotice('cat.png', 'that photo cannot be used: it does not show your place'),
		'cat.png: that photo cannot be used: it does not show your place.'
	);
});
