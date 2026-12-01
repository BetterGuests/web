import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canSendPhotos, photoAccess, photoButton } from './photoAccess.ts';
import type { PhotoAccess } from './types.ts';

const access = (overrides: Partial<PhotoAccess>): PhotoAccess => ({
	state: 'before_checkout',
	checkedOut: false,
	submitted: false,
	...overrides
});

void test('no photo button while the guest is still staying', () => {
	assert.equal(photoButton(access({ state: 'before_checkout' })), 'none');
	assert.equal(canSendPhotos(access({ state: 'before_checkout' })), false);
});

void test('the photo button appears once the server opens photos after checkout', () => {
	assert.equal(photoButton(access({ state: 'open', checkedOut: true })), 'send');
	assert.equal(canSendPhotos(access({ state: 'open' })), true);
});

void test('after the window, the button shows the status only when photos were sent', () => {
	assert.equal(photoButton(access({ state: 'closed', submitted: true })), 'status');
	assert.equal(photoButton(access({ state: 'closed', submitted: false })), 'none');
});

void test('cancelled, declined and unpaid stays never show the button', () => {
	const unpaid = access({ state: 'not_eligible', reason: 'not_paid', checkedOut: true });
	assert.equal(photoButton(unpaid), 'none');
	assert.equal(photoButton(access({ state: 'not_eligible', reason: 'no_chores' })), 'none');
});

void test('an unverified guest who has left is sent to the page that asks them to verify', () => {
	const unverified = access({
		state: 'not_eligible',
		reason: 'verification_required',
		checkedOut: true
	});
	assert.equal(photoButton(unverified), 'send');
	assert.equal(canSendPhotos(unverified), false);
	assert.equal(photoButton({ ...unverified, checkedOut: false }), 'none');
});

void test('an older server without photo state falls back to the server stay phase', () => {
	assert.equal(photoButton(photoAccess({ canEarn: true }, 'checked_in')), 'none');
	assert.equal(photoButton(photoAccess({ canEarn: true }, 'checked_out')), 'send');
	assert.equal(photoButton(photoAccess({ canEarn: false }, 'completed')), 'none');
	assert.equal(photoButton(photoAccess(null, 'checked_out')), 'none');
});
