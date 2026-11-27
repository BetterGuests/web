import type { Conversation, ConversationStay } from '#lib/api/messages.ts';

export interface ListingGroup {
	readonly listingId: string;
	readonly listingTitle: string;
	readonly hosting: boolean;
	readonly conversations: Conversation[];
}

const STATUS_LABELS: Record<ConversationStay['status'], string> = {
	requested: 'Requested',
	pending: 'Awaiting payment',
	confirmed: 'Confirmed',
	completed: 'Completed',
	cancelled: 'Canceled',
	declined: 'Declined'
};

const dayRange = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	timeZone: 'UTC'
});

export function groupByListing(conversations: readonly Conversation[]): ListingGroup[] {
	const groups = new Map<string, ListingGroup>();
	for (const conversation of conversations) {
		const { listingId, listingTitle, role } = conversation;
		const group = groups.get(listingId);
		if (group) group.conversations.push(conversation);
		else
			groups.set(listingId, {
				listingId,
				listingTitle,
				hosting: role === 'host',
				conversations: [conversation]
			});
	}
	return [...groups.values()];
}

export function stayLine(stay: ConversationStay | undefined): string {
	if (!stay) return 'No dates yet';
	const dates = dayRange.formatRange(new Date(stay.startsOn), new Date(stay.endsOn));
	return `${dates} · ${STATUS_LABELS[stay.status]}`;
}
