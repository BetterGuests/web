import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ISSUERS, needsIssuer, passportOnly, readsBarcode, submitPath } from './issuers.ts';
import { sidesFor } from './flow.ts';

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

void test('passport-only and no-barcode states match the server', () => {
	assert.equal(passportOnly('NH'), true);
	assert.equal(passportOnly('RI'), true);
	assert.equal(passportOnly('MO'), false);
	for (const state of ['TX', 'VA', 'OR', 'NE'])
		assert.equal(readsBarcode(state, false), false, state);
	assert.equal(readsBarcode('MO', false), true);
	assert.equal(readsBarcode('MO', true), false, 'a guest can opt out anywhere');
});

void test('without a barcode read only the front is asked for', () => {
	assert.deepEqual(sidesFor('drivers_license', false, true), ['front']);
	assert.deepEqual(sidesFor('drivers_license', false, false), ['front', 'back']);
	assert.deepEqual(sidesFor('passport', false, true), ['passport']);
	assert.equal(
		submitPath('/b', 'x', 'MO', true),
		'/b/sessions/x/submit?issuing_region=MO&barcode=skip'
	);
});

void test('the ID notice explains the barcode choice and the state rules', async () => {
	const { disclosureFor, DOCUMENT_ONLY_VERSION } = await import('./disclosure.ts');
	const text = JSON.stringify(disclosureFor(DOCUMENT_ONLY_VERSION));
	assert.match(text, /choose not to have your barcode read/);
	assert.match(text, /New Hampshire and Rhode Island/);
	const { pages } = await import('#lib/content/legal.ts');
	assert.ok(pages['consumer-health-data']?.legal);
});

void test('New Hampshire and Rhode Island guests are told about the live video check', async () => {
	const { pages } = await import('#lib/content/legal.ts');
	const notice = JSON.stringify(pages['identity-verification']);
	assert.match(notice, /live video call/);
	assert.match(notice, /don’t record the call/);
	assert.ok(passportOnly('NH') && passportOnly('RI') && !passportOnly('TX'));
});
