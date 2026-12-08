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

const edges = { left: -2, right: 4, grab: 0.2, release: 0.7, taunt: 0.96 };

void test('keeps hold of the price edge for the whole drag from left to right', () => {
	for (let ms = 0; ms < SCENE_MS; ms += 50) {
		const frame = sceneAt(ms, edges);
		if (frame.move !== 'drag') continue;
		assert.equal(frame.mirrored, true);
		const handsAt = edges.grab + (edges.release - edges.grab) * frame.pull;
		assert.ok(Math.abs(frame.at - handsAt) < 1e-9);
	}
});

void test('crawls in, drags the price across, lands it, taunts and leaves the site', () => {
	const moves: string[] = [];
	let pull = 0;
	for (let ms = 0; ms < SCENE_MS; ms += 50) {
		const frame = sceneAt(ms, edges);
		if (moves.at(-1) !== frame.move) moves.push(frame.move);
		assert.ok(frame.pull >= pull);
		if (frame.landed) assert.equal(frame.pull, 1);
		pull = frame.pull;
	}
	assert.deepEqual(moves, ['crawl', 'drag', 'crawl', 'tease', 'laugh', 'crawl']);
	assert.equal(sceneAt(0, edges).pull, 0);
	assert.equal(sceneAt(0, edges).at, edges.left);
	assert.ok(sceneAt(SCENE_MS - 1, edges).at > 3.9);
	assert.equal(sceneAt(SCENE_MS, edges).done, true);
});
