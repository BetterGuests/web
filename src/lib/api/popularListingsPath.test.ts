import assert from 'node:assert/strict';
import { test } from 'node:test';
import { popularListingsPath } from './popularListingsPath.ts';

void test('asks for the whole globe when no cities are in view', () => {
	assert.equal(popularListingsPath(), '/api/v1/admin/listings/popular');
});

void test('repeats the city parameter for every city in the frame', () => {
	assert.equal(
		popularListingsPath(['phoenix', 'são paulo']),
		'/api/v1/admin/listings/popular?city=phoenix&city=s%C3%A3o+paulo'
	);
});
