import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fadeSteps, originSteps, sheetKind, sheetSteps } from './sheetNavigation.ts';

const phone = { narrow: true };
const desktop = { narrow: false };

void test('opening a listing from any page slides it up on phones and desktops', () => {
	for (const from of ['/', '/map', '/saved/abc', '/users/7', '/messages/c1']) {
		assert.equal(sheetKind({ from, to: '/stays/9', type: 'link', ...desktop }), 'rise');
		assert.equal(sheetKind({ from, to: '/stays/9', type: 'link', ...phone }), 'rise');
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

void test('a rise starts below the screen and ends covering it', () => {
	const [sheet] = sheetSteps('rise', 20);
	assert.equal(sheet?.layer, 'new');
	assert.equal(sheet.keyframes.at(0)?.translate, '0 100%');
	assert.equal(sheet.keyframes.at(1)?.translate, '0 0');
});

void test('a drop slides the old page away and leaves the new one alone', () => {
	const steps = sheetSteps('drop', 20);
	assert.equal(steps.length, 1);
	assert.equal(steps[0]?.layer, 'old');
	assert.equal(steps[0].keyframes.at(1)?.translate, '0 100%');
});

void test('trip, profile and wishlist pages rise and drop like listings', () => {
	for (const to of ['/trips/t1', '/users/7', '/saved/abc']) {
		assert.equal(sheetKind({ from: '/', to, type: 'link', ...desktop }), 'rise');
		assert.equal(sheetKind({ from: to, to: '/', type: 'popstate', ...phone }), 'drop');
	}
});

void test('reservation details rise from the trip and drop back to it', () => {
	const trip = '/trips/t1';
	const reservation = '/trips/t1/reservation';
	assert.equal(sheetKind({ from: trip, to: reservation, type: 'link', ...desktop }), 'rise');
	assert.equal(sheetKind({ from: reservation, to: trip, type: 'link', ...desktop }), 'drop');
	assert.equal(sheetKind({ from: trip, to: '/trips', type: 'link', ...phone }), 'drop');
});

void test('reduced motion only changes opacity', () => {
	for (const kind of ['rise', 'drop'] as const) {
		for (const step of fadeSteps(kind)) {
			assert.deepEqual(
				step.keyframes.flatMap((frame) => Object.keys(frame)),
				['opacity', 'opacity']
			);
		}
	}
});

void test('a rise from a card starts at the card and a drop returns to it', () => {
	const card = { translate: '10px 20px', clipPath: 'inset(1px 2px round 3px)' };
	assert.equal(originSteps('rise', card)[0]?.keyframes.at(0)?.translate, '10px 20px');
	assert.equal(originSteps('drop', card)[0]?.keyframes.at(1)?.translate, '10px 20px');
});
