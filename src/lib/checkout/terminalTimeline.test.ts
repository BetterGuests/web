import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	EMPTY_HOLD_FRAMES,
	FADE_IN_FRAMES,
	FINALE_FRAMES,
	HANDOFF_SPIN_FRAME,
	SPIN_FRAMES,
	createTerminalTimeline,
	type TerminalFrame,
	type TerminalOutcome
} from './terminalTimeline.ts';

function play(outcomeAt: (tick: number) => TerminalOutcome, ticks: number): TerminalFrame[] {
	const timeline = createTerminalTimeline();
	return Array.from({ length: ticks }, (_, tick) => timeline.next(outcomeAt(tick)));
}

void test('the terminal opens on an empty screen', () => {
	const frames = play(() => 'processing', EMPTY_HOLD_FRAMES);
	assert.ok(frames.every((frame) => frame.screen === null && frame.opacity === 0));
});

void test('the spinner fades in after the empty screen', () => {
	const frames = play(() => 'processing', EMPTY_HOLD_FRAMES + FADE_IN_FRAMES);
	const fading = frames.slice(EMPTY_HOLD_FRAMES).map((frame) => frame.opacity);
	assert.equal(fading[0], 1 / FADE_IN_FRAMES);
	assert.equal(fading.at(-1), 1);
	assert.deepEqual(
		fading,
		[...fading].sort((a, b) => a - b)
	);
});

void test('processing loops the spinner without settling', () => {
	const frames = play(() => 'processing', EMPTY_HOLD_FRAMES + SPIN_FRAMES * 3);
	const spins = frames.slice(EMPTY_HOLD_FRAMES).map((frame) => frame.screen);
	assert.deepEqual(spins.slice(SPIN_FRAMES, SPIN_FRAMES * 2), spins.slice(0, SPIN_FRAMES));
	assert.ok(frames.every((frame) => !frame.settled));
});

void test('approval hands off from the spinner frame the check clip continues from', () => {
	const resultTick = EMPTY_HOLD_FRAMES + 14;
	const frames = play((tick) => (tick < resultTick ? 'processing' : 'approved'), 80);
	const firstFinale = frames.findIndex((frame) => (frame.screen ?? 0) >= SPIN_FRAMES);
	assert.equal(frames[firstFinale - 1]?.screen, HANDOFF_SPIN_FRAME);
	assert.equal(frames[firstFinale]?.screen, SPIN_FRAMES);
	assert.ok(firstFinale > resultTick);
});

void test('approval settles and holds on the check', () => {
	const frames = play(() => 'approved', 60);
	const settled = frames.findIndex((frame) => frame.settled);
	assert.equal(frames[settled]?.screen, SPIN_FRAMES + FINALE_FRAMES - 1);
	assert.ok(
		frames.slice(settled).every((frame) => frame.screen === SPIN_FRAMES + FINALE_FRAMES - 1)
	);
});

void test('failure plays the failed finale', () => {
	const frames = play(() => 'failed', 60);
	assert.equal(frames.at(-1)?.screen, SPIN_FRAMES + FINALE_FRAMES * 2 - 1);
});

void test('a waiting terminal stays empty until the card is in', () => {
	const timeline = createTerminalTimeline();
	const waiting = Array.from({ length: 30 }, () => timeline.next('approved', true));
	assert.ok(waiting.every((frame) => frame.screen === null && !frame.settled));
	const after = Array.from({ length: EMPTY_HOLD_FRAMES + 1 }, () => timeline.next('approved'));
	assert.equal(after.at(-2)?.screen, null);
	assert.equal(after.at(-1)?.screen, 0);
});
