import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	canSendReport,
	MAX_REPORT_DETAILS,
	reasonLabel,
	reasonsFor,
	reportBody,
	reportFailure,
	type ReportDraft
} from './reports.ts';

const draft: ReportDraft = {
	target: 'host',
	reason: 'scam',
	details: '  Asked for a wire transfer.  ',
	context: { bookingId: 'b1' }
};

const values = (target: 'listing' | 'host' | 'guest') =>
	reasonsFor(target).map((reason) => reason.value);

void test('each target offers the reasons the server accepts for it', () => {
	assert.deepEqual(values('listing'), ['inaccurate', 'scam', 'unsafe', 'offensive', 'other']);
	assert.deepEqual(values('host'), [
		'scam',
		'off_platform_payment',
		'harassment',
		'discrimination',
		'unsafe',
		'other'
	]);
	assert.deepEqual(values('guest'), [
		'property_damage',
		'scam',
		'off_platform_payment',
		'harassment',
		'discrimination',
		'unsafe',
		'other'
	]);
});

void test('a report needs a reason that fits the target and some details', () => {
	assert.equal(canSendReport(draft), true);
	assert.equal(canSendReport({ ...draft, reason: '' }), false);
	assert.equal(canSendReport({ ...draft, reason: 'property_damage' }), false);
	assert.equal(canSendReport({ ...draft, details: '   ' }), false);
});

void test('the details limit counts characters, not UTF-16 units', () => {
	assert.equal(canSendReport({ ...draft, details: '🏠'.repeat(MAX_REPORT_DETAILS) }), true);
	assert.equal(canSendReport({ ...draft, details: 'a'.repeat(MAX_REPORT_DETAILS + 1) }), false);
});

void test('the request names exactly one listing, booking or conversation and trims the details', () => {
	assert.deepEqual(reportBody(draft), {
		target: 'host',
		reason: 'scam',
		details: 'Asked for a wire transfer.',
		booking_id: 'b1'
	});
	assert.equal(reportBody({ ...draft, context: { listingId: 'l1' } }).listing_id, 'l1');
	assert.equal(reportBody({ ...draft, context: { conversationId: 'c1' } }).conversation_id, 'c1');
});

void test('server refusals are shown as sentences and other failures are left to the toast', () => {
	assert.equal(
		reportFailure(409, 'you already reported this and our team is reviewing it'),
		'You already reported this and our team is reviewing it.'
	);
	assert.equal(reportFailure(500, 'something went wrong'), null);
	assert.equal(reportFailure(404, ''), null);
});

void test('an unknown reason still reads as words', () => {
	assert.equal(reasonLabel('harassment'), 'Harassment or abuse');
	assert.equal(reasonLabel('brand_new'), 'Something else');
});
