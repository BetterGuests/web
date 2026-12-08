import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dockPose, pageZoom } from './dock.ts';

const numbers = (text: string) => Array.from(text.matchAll(/-?[\d.]+(?:e-?\d+)?/g), Number);
const close = (a: number | undefined, b: number) => {
	assert.ok(a !== undefined && Math.abs(a - b) < 0.001, `${a} is not ${b}`);
};

for (const [name, canvas, layer] of [
	['desktop', { w: 1280, h: 720 }, { w: 1280, h: 720 }],
	['phone', { w: 375, h: 460 }, { w: 375, h: 667 }]
] as const) {
	void test(`the visible part of the game lands exactly on the cabinet screen (${name})`, () => {
		const hole = { x: 700, y: 180, w: 320, h: 240 };
		const pose = dockPose(hole, canvas, layer, 10);
		const [top, right, bottom, left] = numbers(pose.clip);
		close(pose.x + (left ?? 0) * pose.scale, hole.x);
		close(pose.y + (top ?? 0) * pose.scale, hole.y);
		close((layer.w - (left ?? 0) - (right ?? 0)) * pose.scale, hole.w);
		close((layer.h - (top ?? 0) - (bottom ?? 0)) * pose.scale, hole.h);
	});

	void test(`the cabinet and the game finish the zoom in the same place (${name})`, () => {
		const hole = { x: 700, y: 180, w: 320, h: 240 };
		const pose = dockPose(hole, canvas, layer, 10);
		const at = { x: 0, y: -140 };
		const [x = 0, y = 0, zoom = 0] = numbers(pageZoom(pose, at));
		const middleX = at.x + x + zoom * (hole.x + hole.w / 2 - at.x);
		const middleY = at.y + y + zoom * (hole.y + hole.h / 2 - at.y);
		close(middleX, canvas.w / 2);
		close(middleY, canvas.h / 2);
	});
}
