import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
	canSendFeedback,
	feedbackBody,
	groupByStep,
	isScreenshotKey,
	stepForPath,
	type FeedbackDraft
} from './feedback.ts';

const press = (key: string, code: string, metaKey = false, shiftKey = false) => ({
	key,
	code,
	metaKey,
	shiftKey
});

const draft: FeedbackDraft = {
	kind: 'bug',
	step: 'arrival',
	message: '  The door code is missing.  ',
	page: '/trips/1',
	screenshot: null
};

void test('screenshot keys are noticed and ordinary shortcuts are not', () => {
	assert.equal(isScreenshotKey(press('PrintScreen', 'PrintScreen')), true);
	assert.equal(isScreenshotKey(press('$', 'Digit4', true, true)), true);
	assert.equal(isScreenshotKey(press('S', 'KeyS', true, true)), true);
	assert.equal(isScreenshotKey(press('4', 'Digit4')), false);
	assert.equal(isScreenshotKey(press('s', 'KeyS', true)), false);
	assert.equal(isScreenshotKey(press('Z', 'KeyZ', true, true)), false);
});

void test('the step starts on the part of the stay the page belongs to', () => {
	assert.equal(stepForPath('/stays/abc'), 'booking');
	assert.equal(stepForPath('/book/abc/pay'), 'booking');
	assert.equal(stepForPath('/hosting/requests'), 'host_approval');
	assert.equal(stepForPath('/trips/abc'), 'arrival');
	assert.equal(stepForPath('/trips/abc/checkout'), 'checkout');
	assert.equal(stepForPath('/hosting/payouts'), 'payout');
	assert.equal(stepForPath('/trips'), 'general');
	assert.equal(stepForPath('/'), 'general');
});

void test('blank feedback cannot be sent and sent feedback is trimmed', () => {
	assert.equal(canSendFeedback({ ...draft, message: '   ' }), false);
	assert.equal(canSendFeedback(draft), true);
	assert.deepEqual(feedbackBody(draft, ''), {
		kind: 'bug',
		step: 'arrival',
		message: 'The door code is missing.',
		platform: 'web',
		page: '/trips/1'
	});
});

void test('team feedback is grouped in the order of a stay and empty steps are left out', () => {
	const groups = groupByStep([{ step: 'payout' }, { step: 'booking' }, { step: 'payout' }]);
	assert.deepEqual(
		groups.map((group) => [group.value, group.items.length]),
		[
			['booking', 1],
			['payout', 2]
		]
	);
});
