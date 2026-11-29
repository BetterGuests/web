import assert from 'node:assert/strict';
import { test } from 'node:test';
import { claimReturnUrl, idCheckUrl, rememberReturn, returnedInquiryId } from './hostedFlow.ts';

const ORIGIN = 'https://app.test';
const INQUIRY = { inquiryId: 'inq_abc123', sessionToken: 'token.with+symbols&=', hostedUrl: '' };
const STRIPE_INQUIRY = {
	inquiryId: 'vs_abc123',
	sessionToken: '',
	hostedUrl: 'https://verify.stripe.com/start/abc'
};

function memory() {
	const values = new Map<string, string>();
	return {
		getItem: (key: string) => values.get(key) ?? null,
		setItem: (key: string, value: string) => {
			values.set(key, value);
		},
		removeItem: (key: string) => {
			values.delete(key);
		}
	};
}

void test('a started check goes to the Persona page with its session', () => {
	const url = new URL(idCheckUrl(INQUIRY, ORIGIN, null));

	assert.equal(url.origin + url.pathname, 'https://inquiry.withpersona.com/verify');
	assert.equal(url.searchParams.get('inquiry-id'), INQUIRY.inquiryId);
	assert.equal(url.searchParams.get('session-token'), INQUIRY.sessionToken);
	assert.equal(url.searchParams.get('redirect-uri'), `${ORIGIN}/verify`);
});

void test('Persona sends people back to the verify page with where they were going', () => {
	const next = '/stays/42?checkin=2026-12-01&guests=2';
	const url = new URL(idCheckUrl(INQUIRY, ORIGIN, next));
	const back = new URL(url.searchParams.get('redirect-uri') ?? '');

	assert.equal(back.pathname, '/verify');
	assert.equal(back.searchParams.get('next'), next);
});

void test('a check that already finished skips Persona and shows its result', () => {
	const url = new URL(idCheckUrl({ ...INQUIRY, sessionToken: '' }, ORIGIN, '/account'));

	assert.equal(url.origin + url.pathname, `${ORIGIN}/verify`);
	assert.equal(returnedInquiryId(url), INQUIRY.inquiryId);
	assert.equal(url.searchParams.get('next'), '/account');
});

void test('a normal visit to the verify page is not a return from Persona', () => {
	assert.equal(returnedInquiryId(new URL(`${ORIGIN}/verify?next=%2Faccount`)), '');
});

void test('a check with its own hosted page goes straight there', () => {
	assert.equal(idCheckUrl(STRIPE_INQUIRY, ORIGIN, '/account'), STRIPE_INQUIRY.hostedUrl);
});

void test('coming back from a hosted page finds the check and where the person was going', () => {
	const storage = memory();
	rememberReturn(STRIPE_INQUIRY, '/account', storage);
	const url = new URL(claimReturnUrl(ORIGIN, storage));

	assert.equal(returnedInquiryId(url), STRIPE_INQUIRY.inquiryId);
	assert.equal(url.searchParams.get('next'), '/account');
	assert.equal(claimReturnUrl(ORIGIN, storage), '');
});

void test('a Persona check leaves nothing behind to claim', () => {
	const storage = memory();
	rememberReturn(INQUIRY, '/account', storage);

	assert.equal(claimReturnUrl(ORIGIN, storage), '');
});

void test('a damaged saved return is ignored', () => {
	const storage = memory();
	storage.setItem('bg.idCheck.return', '{not json');

	assert.equal(claimReturnUrl(ORIGIN, storage), '');
});
