import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	OUTSIDE_PICTURE,
	cardInFrame,
	captureHint,
	framesNeeded,
	lumaFrame,
	photoProblems,
	sampleGuide,
	sighting,
	steadyCount,
	subjectInOval,
	type Frame
} from './autoCapture.ts';

const SIZE = { width: 320, height: 208 };
const SELFIE = { width: 320, height: 427 };
const TABLE = 70;
const CARD = 180;

function picture(shade: (x: number, y: number) => number, size = SIZE): Frame {
	const luma = new Int16Array(size.width * size.height);
	for (let y = 0; y < size.height; y += 1) {
		for (let x = 0; x < size.width; x += 1) luma[y * size.width + x] = shade(x, y);
	}
	return { ...size, luma };
}

function card({ grow = 1, tilt = 0, shift = 0 } = {}): Frame {
	const guide = sampleGuide(SIZE);
	const centerX = SIZE.width / 2 + shift;
	const centerY = SIZE.height / 2;
	return picture((x, y) => {
		const level = x - centerX;
		const upright = y - centerY - tilt * level;
		const inside =
			Math.abs(level + tilt * (y - centerY)) < (guide.width * grow) / 2 &&
			Math.abs(upright) < (guide.height * grow) / 2;
		return inside ? CARD : TABLE;
	});
}

void test('a card filling the guide is found, even slightly tilted or off centre', () => {
	const guide = sampleGuide(SIZE);
	assert.ok(cardInFrame(card(), guide));
	assert.ok(cardInFrame(card({ tilt: 0.05 }), guide));
	assert.ok(cardInFrame(card({ shift: 6 }), guide));
});

void test('an empty table, noise, or a card held too far away is not a card', () => {
	const guide = sampleGuide(SIZE);
	assert.ok(
		!cardInFrame(
			picture(() => TABLE),
			guide
		)
	);
	assert.ok(
		!cardInFrame(
			picture((x, y) => ((x * 7919 + y * 104729) % 97 < 4 ? CARD : TABLE)),
			guide
		)
	);
	assert.ok(!cardInFrame(card({ grow: 0.6 }), guide));
});

void test('the edge of the camera picture is never mistaken for a card edge', () => {
	const guide = sampleGuide(SIZE);
	const framedByNothing = picture((x, y) =>
		x < guide.x || x > guide.x + guide.width || y < guide.y || y > guide.y + guide.height
			? OUTSIDE_PICTURE
			: TABLE
	);
	assert.ok(!cardInFrame(framedByNothing, guide));
});

void test('a card has to stay still before it counts as steady', () => {
	const still = card();
	assert.equal(sighting(null, still, 'card'), 'moving');
	assert.equal(sighting(card({ shift: 9 }), still, 'card'), 'moving');
	assert.equal(sighting(still, still, 'card'), 'steady');
	assert.equal(
		sighting(
			still,
			picture(() => TABLE),
			'card'
		),
		'searching'
	);
	assert.equal(
		sighting(
			still,
			picture(() => 20),
			'card'
		),
		'dark'
	);
});

void test('losing the subject starts the steady count again, a wobble only costs a little', () => {
	assert.equal(steadyCount(3, 'steady'), 4);
	assert.equal(steadyCount(3, 'moving'), 2);
	assert.equal(steadyCount(0, 'moving'), 0);
	assert.equal(steadyCount(3, 'searching'), 0);
	assert.equal(steadyCount(3, 'dark'), 0);
});

void test('a card sitting a little inside the frame is still found', () => {
	const guide = sampleGuide(SIZE);
	assert.ok(cardInFrame(card({ grow: 0.9 }), guide));
	assert.ok(cardInFrame(card({ grow: 0.82 }), guide));
	assert.ok(cardInFrame(card({ grow: 0.82, tilt: 0.06, shift: 5 }), guide));
	assert.ok(cardInFrame(card({ grow: 1.04 }), guide));
});

void test('a card that spills well past the frame is not accepted', () => {
	assert.ok(!cardInFrame(card({ grow: 1.3 }), sampleGuide(SIZE)));
});

function noisy(frame: Frame, amount: number, seed: number): Frame {
	let state = seed;
	const next = () => {
		state = (state * 1664525 + 1013904223) >>> 0;
		return state / 4294967296 - 0.5;
	};
	return { ...frame, luma: frame.luma.map((value) => value + Math.round(next() * amount * 2)) };
}

void test('camera noise on a held-still card does not read as movement', () => {
	const base = card();
	assert.equal(sighting(noisy(base, 12, 1), noisy(base, 12, 2), 'card'), 'steady');
	const face = picture(
		(x, y) => ((Math.floor(x / 24) + Math.floor(y / 24)) % 2 ? 190 : 100),
		SELFIE
	);
	assert.equal(sighting(noisy(face, 12, 3), noisy(face, 12, 4), 'selfie'), 'steady');
});

void test('a small hand wobble is steady, a real move is not', () => {
	assert.equal(sighting(card(), card({ shift: 1 }), 'card'), 'steady');
	assert.equal(sighting(card(), card({ shift: 8 }), 'card'), 'moving');
});

void test('the finished photo is held to the server’s blur, glare and darkness limits', () => {
	const sharp = picture((x, y) => ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? 200 : 90));
	assert.deepEqual(photoProblems(sharp), []);
	assert.deepEqual(photoProblems(picture(() => 128)), ['blurry']);
	assert.deepEqual(photoProblems(picture(() => 255)), ['blurry', 'glare']);
	assert.deepEqual(photoProblems(picture(() => 30)), ['blurry', 'too_dark']);
});

void test('a selfie needs something in the outline, not a blank wall', () => {
	const guide = sampleGuide(SELFIE);
	const wall = picture(() => 150, SELFIE);
	const features = picture(
		(x, y) => ((Math.floor(x / 24) + Math.floor(y / 24)) % 2 ? 190 : 100),
		SELFIE
	);
	assert.ok(!subjectInOval(wall, guide));
	assert.ok(subjectInOval(features, guide));
	assert.equal(sighting(wall, wall, 'selfie'), 'searching');
	assert.equal(sighting(features, features, 'selfie'), 'steady');
});

void test('a selfie counts down before it is taken, a card does not', () => {
	assert.ok(framesNeeded('selfie') > framesNeeded('card'));
	assert.equal(captureHint('selfie', 'steady', 1), 'Hold still… 3');
	assert.equal(captureHint('selfie', 'steady', 6), 'Hold still… 2');
	assert.equal(captureHint('selfie', 'steady', 11), 'Hold still… 1');
	assert.equal(captureHint('card', 'steady', 3), 'Hold still');
});

void test('transparent pixels are marked as outside the picture', () => {
	const rgba = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 0]);
	assert.deepEqual([...lumaFrame(rgba, { width: 2, height: 1 }).luma], [255, OUTSIDE_PICTURE]);
});
