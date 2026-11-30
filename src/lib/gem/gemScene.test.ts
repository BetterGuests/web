import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	gemMesh,
	gemPose,
	sparklesAt,
	JUMP_PX,
	SPIN_DELAY_MS,
	SPIN_END_MS,
	VERTEX_FLOATS
} from './gemScene.ts';

void test('stays low poly', () => {
	assert.equal(gemMesh().count / 3, 16);
});

void test('every facet normal points out of the gem', () => {
	const { vertices, count } = gemMesh();
	assert.equal(vertices.length, count * VERTEX_FLOATS);
	for (let index = 0; index < count; index += 1) {
		const at = index * VERTEX_FLOATS;
		const [x = 0, y = 0, z = 0, , , nx = 0, ny = 0, nz = 0] = vertices.slice(at, at + 8);
		assert.ok(x * nx + y * ny + z * nz > 0);
	}
});

void test('texture coordinates stay inside the picture', () => {
	const { vertices, count } = gemMesh();
	for (let index = 0; index < count; index += 1) {
		const at = index * VERTEX_FLOATS + 3;
		for (const value of vertices.slice(at, at + 2)) assert.ok(value >= 0 && value <= 1);
	}
});

void test('turns exactly once and settles facing front', () => {
	assert.equal(gemPose(0).angle, -2 * Math.PI);
	const settled = gemPose(SPIN_END_MS);
	assert.equal(Math.abs(settled.angle), 0);
	assert.equal(settled.lift, 0);
	assert.equal(settled.motion, 0);
});

void test('hops four pixels halfway through the spin', () => {
	const halfway = (SPIN_DELAY_MS + SPIN_END_MS) / 2;
	assert.equal(gemPose(halfway).lift, JUMP_PX);
	assert.equal(JUMP_PX, 4);
});

void test('the shine circles once while spinning and stops after', () => {
	const quarters = [0.25, 0.5, 0.75].map(
		(part) => gemPose(SPIN_DELAY_MS + (SPIN_END_MS - SPIN_DELAY_MS) * part).shine ?? -1
	);
	assert.deepEqual(
		quarters,
		[...quarters].sort((a, b) => a - b)
	);
	assert.equal(gemPose(0).shine, null);
	assert.equal(gemPose(SPIN_END_MS).shine, null);
});

void test('the still frame has no glint, flash or sparkles', () => {
	const still = gemPose(null);
	assert.equal(still.angle, 0);
	assert.equal(still.lift, 0);
	assert.equal(still.shine, null);
	assert.equal(still.glint, null);
	assert.equal(still.flash, 0);
	assert.deepEqual(sparklesAt(null), []);
});

void test('the glint repeats every four seconds', () => {
	assert.equal(gemPose(1800).glint, gemPose(5800).glint);
	assert.notEqual(gemPose(1800).glint, null);
	assert.equal(gemPose(3500).glint, null);
});

void test('sparkles burst once and then only twinkle', () => {
	assert.ok(sparklesAt(1100).length >= 3);
	assert.ok(sparklesAt(9700).length <= 1);
});
