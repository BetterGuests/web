import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sheetKind, sheetSteps } from './sheetNavigation.ts';

const phone = { narrow: true };
const desktop = { narrow: false };
const view = { width: 390, height: 800 };
const card = { top: 200, right: 370, bottom: 420, left: 20 };

void test('opening a listing from any page grows it out of the click', () => {
	for (const from of ['/', '/map', '/saved/abc', '/users/7', '/messages/c1']) {
		assert.equal(sheetKind({ from, to: '/stays/9', type: 'link', ...desktop }), 'grow');
	}
});

void test('moving between listings and reloading in place is not a sheet', () => {
	assert.equal(sheetKind({ from: '/stays/1', to: '/stays/2', type: 'link', ...phone }), undefined);
});

void test('going back from a listing drops it, but moving forward to the request page does not', () => {
	assert.equal(sheetKind({ from: '/stays/1', to: '/', type: 'popstate', ...desktop }), 'drop');
	assert.equal(
		sheetKind({ from: '/stays/1', to: '/request', type: 'goto', ...desktop }),
		undefined
	);
});

void test('a conversation rises from the bottom on phones only', () => {
	assert.equal(
		sheetKind({ from: '/messages', to: '/messages/c1', type: 'link', ...phone }),
		'rise'
	);
	assert.equal(sheetKind({ from: '/stays/1', to: '/messages/c1', type: 'goto', ...phone }), 'rise');
	assert.equal(
		sheetKind({ from: '/messages', to: '/messages/c1', type: 'link', ...desktop }),
		undefined
	);
});

void test('leaving a conversation for the inbox drops the sheet on phones', () => {
	assert.equal(
		sheetKind({ from: '/messages/c1', to: '/messages', type: 'link', ...phone }),
		'drop'
	);
	assert.equal(sheetKind({ from: '/messages/c1', to: '/', type: 'popstate', ...phone }), 'drop');
	assert.equal(
		sheetKind({ from: '/messages/c1', to: '/messages', type: 'link', ...desktop }),
		undefined
	);
});

void test('switching conversations keeps the sheet where it is', () => {
	assert.equal(
		sheetKind({ from: '/messages/a', to: '/messages/b', type: 'link', ...phone }),
		undefined
	);
});

void test('a grow starts on the clicked card and ends on the whole screen', () => {
	const [sheet] = sheetSteps('grow', card, view, 20);
	assert.equal(sheet?.layer, 'new');
	assert.equal(sheet.keyframes.at(0)?.clipPath, 'inset(200px 20px 380px 20px round 20px)');
	assert.equal(sheet.keyframes.at(1)?.clipPath, 'inset(0px 0px 0px 0px round 0px)');
});

void test('a grow with no known click rises from the bottom instead', () => {
	const [sheet] = sheetSteps('grow', undefined, view, 20);
	assert.equal(sheet?.keyframes[0]?.transform, 'translateY(100%)');
});

void test('a drop slides the old page away and leaves the new one alone', () => {
	const steps = sheetSteps('drop', undefined, view, 20);
	assert.equal(steps.length, 1);
	assert.equal(steps[0]?.layer, 'old');
	assert.equal(steps[0].keyframes.at(1)?.transform, 'translateY(100%)');
});
