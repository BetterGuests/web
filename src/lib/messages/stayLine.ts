import type { ConversationStay } from '#lib/api/messages.ts';

const dayRange = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	timeZone: 'UTC'
});

export function stayLine(stay: ConversationStay | undefined, listingTitle: string): string {
	if (!stay) return listingTitle;
	const dates = dayRange.formatRange(new Date(stay.startsOn), new Date(stay.endsOn));
	return `${dates} · ${listingTitle}`;
}
