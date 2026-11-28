import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dateSpan, exportPath, feedNote, parseCalendarSync, syncedAgo } from './calendarSync.ts';

const NOW = Date.parse('2027-01-02T12:00:00Z');

void test('the sync age reads in plain units', () => {
	assert.equal(syncedAgo('', NOW), 'Not synced yet');
	assert.equal(syncedAgo('2027-01-02T11:59:40Z', NOW), 'Synced just now');
	assert.equal(syncedAgo('2027-01-02T11:59:00Z', NOW), 'Synced 1 minute ago');
	assert.equal(syncedAgo('2027-01-02T09:00:00Z', NOW), 'Synced 3 hours ago');
	assert.equal(syncedAgo('2026-12-31T12:00:00Z', NOW), 'Synced 2 days ago');
});

void test('a failing calendar says so and keeps its last good time', () => {
	const [feed] = parseCalendarSync({
		feeds: [
			{
				id: '1',
				name: 'Airbnb',
				last_synced_at: '2027-01-02T11:00:00Z',
				last_error: 'we could not open that calendar link'
			}
		]
	}).feeds;
	assert.ok(feed);
	assert.equal(
		feedNote(feed, NOW),
		'Synced 1 hour ago. Last try failed: we could not open that calendar link.'
	);
});

void test('dates do not shift with the viewer time zone', () => {
	assert.equal(
		dateSpan({ feedName: '', startsOn: '2027-01-05', endsOn: '2027-01-08' }),
		'Jan 5 to Jan 8'
	);
	assert.equal(exportPath('a_b-c'), '/api/v1/calendars/a_b-c.ics');
});
