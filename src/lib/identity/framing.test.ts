import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MIN_PHOTO_SHORT_SIDE, aspectFor, cropRect, guideRect } from './framing.ts';

void test('the guide stays inside portrait and landscape stages', () => {
	for (const stage of [
		{ width: 390, height: 700 },
		{ width: 844, height: 300 }
	]) {
		const guide = guideRect(stage, aspectFor('front'));
		assert.ok(guide.x >= 0 && guide.y >= 0);
		assert.ok(guide.x + guide.width <= stage.width);
		assert.ok(guide.y + guide.height <= stage.height);
		assert.ok(Math.abs(guide.width / guide.height - aspectFor('front')) < 0.001);
	}
});

void test('the photo is the framed area with a margin, centred like the preview', () => {
	const video = { width: 2160, height: 3840 };
	const stage = { width: 390, height: 700 };
	const guide = guideRect(stage, aspectFor('front'));
	const crop = cropRect(video, stage, guide);
	assert.ok(crop.width <= video.width && crop.height < video.height);
	assert.ok(Math.abs(crop.x + crop.width / 2 - video.width / 2) <= 1);
	assert.ok(Math.abs(crop.y + crop.height / 2 - video.height / 2) <= 1);
	assert.ok(crop.width > guide.width / (video.width / stage.width));
});

void test('a low resolution camera never yields a photo the server would refuse', () => {
	const video = { width: 720, height: 1280 };
	const stage = { width: 390, height: 700 };
	const crop = cropRect(video, stage, guideRect(stage, aspectFor('back')));
	assert.ok(Math.min(crop.width, crop.height) >= MIN_PHOTO_SHORT_SIDE);
	assert.ok(crop.x >= 0 && crop.y >= 0);
	assert.ok(crop.x + crop.width <= video.width && crop.y + crop.height <= video.height);
});

void test('an unmeasured stage keeps the whole frame', () => {
	const video = { width: 1920, height: 1080 };
	const empty = { width: 0, height: 0 };
	assert.deepEqual(cropRect(video, empty, guideRect(empty, aspectFor('front'))), {
		x: 0,
		y: 0,
		...video
	});
});
