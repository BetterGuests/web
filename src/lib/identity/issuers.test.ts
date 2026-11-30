import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ISSUERS, needsIssuer, submitPath } from './issuers.ts';

void test('only licenses and state IDs ask for the issuing state', () => {
	assert.equal(needsIssuer('drivers_license'), true);
	assert.equal(needsIssuer('state_id'), true);
	assert.equal(needsIssuer('passport'), false);
});

void test('the issuing state travels with the submit', () => {
	assert.equal(
		submitPath('/api/v1/identity', 'abc', 'NH'),
		'/api/v1/identity/sessions/abc/submit?issuing_region=NH'
	);
	assert.equal(submitPath('/api/v1/identity', 'abc', ''), '/api/v1/identity/sessions/abc/submit');
});

void test('the list has New Hampshire and Rhode Island and no duplicates', () => {
	const codes = ISSUERS.map(([code]) => code);
	assert.ok(codes.includes('NH') && codes.includes('RI'));
	assert.equal(new Set(codes).size, codes.length);
	assert.ok(codes.every((code) => /^[A-Z]{2}$/.test(code)));
});
