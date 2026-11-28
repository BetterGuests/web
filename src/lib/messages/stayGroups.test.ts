import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Conversation } from '#lib/api/messages.ts';
import { groupByListing, stayLine } from './stayGroups.ts';

function conversation(id: string, listingId: string, role: Conversation['role']): Conversation {
	return {
		id,
		listingId,
		listingTitle: `Listing ${listingId}`,
		role,
		counterpartyName: 'Maria S.',
		lastMessagePreview: '',
		unreadCount: 0,
		canDelete: false,
		pinned: false,
		stayEnded: false,
		damageReportable: false
	};
}

const plain = (text: string) => text.replace(/\s+/g, ' ');

void test('conversations about one listing share a group, ordered by the newest thread', () => {
	const groups = groupByListing([
		conversation('1', 'lake', 'host'),
		conversation('2', 'cabin', 'guest'),
		conversation('3', 'lake', 'host')
	]);
	assert.deepEqual(
		groups.map((group) => [group.listingId, group.hosting, group.conversations.map((c) => c.id)]),
		[
			['lake', true, ['1', '3']],
			['cabin', false, ['2']]
		]
	);
});

void test('a conversation with no booking says there are no dates', () => {
	assert.equal(stayLine(undefined), 'No dates yet');
});

void test('stay dates are read as calendar days, whatever the time zone', () => {
	const line = stayLine({
		bookingId: 'b',
		startsOn: '2026-11-28',
		endsOn: '2026-12-02',
		status: 'pending'
	});
	assert.equal(plain(line), 'Nov 28 – Dec 2 · Awaiting payment');
});
