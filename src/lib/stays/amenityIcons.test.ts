import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AMENITY_PATHS, amenityIcon, amenityIconPath } from './amenityIcons.ts';

void test('a display label resolves to the icon for its key', () => {
	assert.equal(amenityIcon('Air conditioning'), 'amenity-air_conditioning');
	assert.equal(amenityIconPath(amenityIcon('Wifi')), AMENITY_PATHS.wifi);
});

void test('an unknown amenity falls back to the check icon', () => {
	assert.equal(amenityIcon('Helipad'), 'check');
	assert.equal(amenityIcon('constructor'), 'check');
	assert.equal(amenityIconPath('check'), undefined);
});
