import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { AMENITY_PATHS, amenityIcon, amenityIconPath } from './amenityIcons.ts';

const serverDomain = new URL('../../../../server/internal/listings/domain.go', import.meta.url);

void test(
	'every amenity the server accepts has its own icon',
	{ skip: !existsSync(serverDomain) },
	() => {
		const source = readFileSync(serverDomain, 'utf8');
		const keys = [...source.matchAll(/^\s*\w+\s+Amenity = "(\w+)"$/gm)].map((match) => match[1]);
		assert.ok(keys.length > 0);
		assert.deepEqual(
			keys.filter((key) => !Object.hasOwn(AMENITY_PATHS, key ?? '')),
			[]
		);
	}
);

void test('a display label resolves to the icon for its key', () => {
	assert.equal(amenityIcon('Air conditioning'), 'amenity-air_conditioning');
	assert.equal(amenityIconPath(amenityIcon('Wifi')), AMENITY_PATHS.wifi);
});

void test('an unknown amenity falls back to the check icon', () => {
	assert.equal(amenityIcon('Helipad'), 'check');
	assert.equal(amenityIcon('constructor'), 'check');
	assert.equal(amenityIconPath('check'), undefined);
});
