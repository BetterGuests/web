import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENE_MS, sceneAt, shouldStart } from './scene.ts';

const view = { bottom: 900, viewportHeight: 1000, phone: false, pinned: false };

void test('starts at 30% from the top on desktop and 50% on phones', () => {
	assert.equal(shouldStart({ ...view, top: 310 }), false);
	assert.equal(shouldStart({ ...view, top: 300 }), true);
	assert.equal(shouldStart({ ...view, top: 510, phone: true }), false);
	assert.equal(shouldStart({ ...view, top: 500, phone: true }), true);
});

void test('starts when a pinned card cannot rise to the line, and never offscreen', () => {
	assert.equal(shouldStart({ ...view, top: 450, pinned: true }), true);
	assert.equal(shouldStart({ ...view, top: -300, bottom: -10 }), false);
	assert.equal(shouldStart({ ...view, top: 1200, bottom: 1400, pinned: true }), false);
});

void test('drags the card in, flips, crosses over, laughs and leaves', () => {
	const moves: string[] = [];
	let drag = 0;
	for (let ms = 0; ms < SCENE_MS; ms += 50) {
		const frame = sceneAt(ms);
		if (moves.at(-1) !== frame.move) moves.push(frame.move);
		assert.ok(frame.drag >= drag);
		drag = frame.drag;
	}
	assert.deepEqual(moves, ['scurry', 'pull', 'flip', 'scurry', 'laugh', 'scurry']);
	assert.equal(sceneAt(SCENE_MS).done, true);
	assert.equal(sceneAt(SCENE_MS).drag, 1);
});
