import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	accuracyPixels,
	failureStatus,
	glideStart,
	locateZoom,
	LOCATE_MAX_ZOOM,
	LOCATE_MIN_ZOOM,
	metersPerPixel,
	shouldAdopt,
	type Fix
} from './geolocate.ts';

const fix = (patch: Partial<Fix> = {}): Fix => ({
	lat: 30.2672,
	lon: -97.7431,
	accuracy: 20,
	time: 1_000_000,
	...patch
});

void test('browser error codes map to a denied, unavailable or timeout status', () => {
	assert.equal(failureStatus(1), 'denied');
	assert.equal(failureStatus(2), 'unavailable');
	assert.equal(failureStatus(3), 'timeout');
	assert.equal(failureStatus(99), 'unavailable');
});

void test('a pixel covers half the ground at the next zoom', () => {
	assert.ok(Math.abs(metersPerPixel(0, 10) / metersPerPixel(0, 11) - 2) < 1e-9);
	assert.ok(metersPerPixel(60, 10) < metersPerPixel(0, 10));
});

void test('the accuracy circle grows as the map zooms in', () => {
	assert.ok(accuracyPixels(50, 30, 16) > accuracyPixels(50, 30, 14));
	assert.equal(accuracyPixels(-5, 30, 14), 0);
});

void test('a coarse fix frames wider than a sharp one, within the allowed zooms', () => {
	const coarse = locateZoom(2000, 30, 390);
	const sharp = locateZoom(15, 30, 390);
	assert.ok(coarse < sharp);
	assert.equal(locateZoom(1_000_000, 30, 390), LOCATE_MIN_ZOOM);
	assert.equal(locateZoom(0.5, 30, 390), LOCATE_MAX_ZOOM);
});

void test('the first fix is always taken', () => {
	assert.equal(shouldAdopt(null, fix()), true);
});

void test('a repeat reading that only jitters is skipped', () => {
	const prev = fix();
	assert.equal(shouldAdopt(prev, fix({ time: prev.time + 1000, lon: prev.lon + 0.000001 })), false);
});

void test('a sharper reading is taken even when the guest has not moved', () => {
	const prev = fix({ accuracy: 300 });
	assert.equal(shouldAdopt(prev, fix({ accuracy: 12, time: prev.time + 1000 })), true);
});

void test('a coarse fix right after a sharp one is ignored, a later one is not', () => {
	const prev = fix({ accuracy: 10 });
	const coarse = { accuracy: 800, lat: prev.lat + 0.001 };
	assert.equal(shouldAdopt(prev, fix({ ...coarse, time: prev.time + 2000 })), false);
	assert.equal(shouldAdopt(prev, fix({ ...coarse, time: prev.time + 60_000 })), true);
});

void test('the dot glides over a short hop and jumps over a long one', () => {
	const prev = fix();
	assert.equal(glideStart(null, prev), false);
	assert.equal(glideStart(prev, fix({ lat: prev.lat + 0.001 })), true);
	assert.equal(glideStart(prev, fix({ lat: prev.lat + 0.5 })), false);
});
