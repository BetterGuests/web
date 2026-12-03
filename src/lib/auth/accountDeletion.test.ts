import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deletionMessage, parseDeletionPreview } from '#lib/auth/accountDeletion.ts';

void test('a blocked account is told what to finish', () => {
	const preview = parseDeletionPreview({
		allowed: false,
		blockers: [{ listing_title: 'Desert House' }]
	});
	assert.equal(preview.allowed, false);
	assert.match(deletionMessage(preview), /Desert House: This booking is still open/);
});

void test('a host is warned that upcoming bookings are cancelled', () => {
	const message = deletionMessage(
		parseDeletionPreview({ allowed: true, blockers: [], hosted_stays_to_cancel: 2 })
	);
	assert.match(message, /2 upcoming bookings at your places will be cancelled/);
});

void test('a guest is warned that trips are not cancelled by deleting', () => {
	const message = deletionMessage(
		parseDeletionPreview({ allowed: true, blockers: [], trips_ahead: 1 })
	);
	assert.match(message, /Deleting does not cancel it/);
});

void test('an unreadable answer never counts as allowed', () => {
	assert.equal(parseDeletionPreview(null).allowed, false);
});
