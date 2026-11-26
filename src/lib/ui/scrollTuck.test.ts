import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHOWN, nextScrollTuck, type ScrollTuck } from './scrollTuck.ts';

function after(...positions: number[]): ScrollTuck {
	return positions.reduce(nextScrollTuck, SHOWN);
}

void test('stays put near the top of the page', () => {
	assert.equal(after(40, 96).tucked, false);
});

void test('tucks away when scrolling down', () => {
	assert.equal(after(200, 400).tucked, true);
});

void test('comes back as soon as the page scrolls up', () => {
	assert.equal(after(200, 400, 380).tucked, false);
});

void test('ignores tiny jitters', () => {
	assert.equal(after(200, 400, 396).tucked, true);
});

void test('adds up slow scrolling', () => {
	assert.equal(after(200, 400, 396, 392).tucked, false);
});

void test('comes back on reaching the top', () => {
	assert.equal(after(200, 400, 0).tucked, false);
});
