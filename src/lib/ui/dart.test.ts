import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	A,
	T_FADE,
	T_REST,
	T_SENT,
	T_THROW,
	T_TICK,
	T_WORD,
	facets,
	sample,
	wakePath
} from './dart.ts';

const corners = (t: number) =>
	facets(sample(t)).flatMap((f) => f.pts.map((p) => [p.x, p.y] as const));

void test('at rest the paper is the button: flat, and inside its box', () => {
	for (const [x, y] of corners(0)) {
		assert.ok(Math.abs(x) <= 0.5 + 1e-9, `x ${x}`);
		assert.ok(Math.abs(y) <= A / 2 + 1e-9, `y ${y}`);
	}
	for (const f of facets(sample(0))) for (const p of f.pts) assert.ok(Math.abs(p.z) < 1e-9);
});

void test('the steps happen in order: fold, throw, fade, Sent, tick, rest', () => {
	assert.ok(T_THROW[0] < T_FADE[1]);
	assert.ok(T_FADE[1] <= T_SENT);
	assert.equal(T_WORD[0], T_SENT);
	assert.ok(T_WORD[1] <= T_TICK[1]);
	assert.ok(T_TICK[1] <= T_REST);
});

void test('it is thrown up and to the right', () => {
	const before = sample(T_THROW[0]);
	const after = sample(T_THROW[1]);
	assert.ok(after.x > before.x + 1, 'moves right by more than a button width');
	assert.ok(after.y < before.y, 'moves up');
});

void test('it fades out instead of leaving the frame', () => {
	assert.equal(sample(0).fade, 1);
	assert.equal(sample(T_FADE[1]).fade, 0);
});

void test('speed lines appear only once it is thrown', () => {
	assert.equal(wakePath(T_THROW[0] - 1, 1), '');
	assert.match(wakePath(T_THROW[0] + 120, 1), /^M/);
	assert.match(wakePath(T_THROW[0] + 120, -1), /^M/);
});
