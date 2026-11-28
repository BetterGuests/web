import { formatRange } from '#lib/api/bookings.ts';
import type { PendingSubmission } from './types.ts';

export function photoMeta(
	item: Pick<PendingSubmission, 'guestName' | 'listingTitle' | 'startsOn' | 'endsOn'>,
	sentAt: string
): string {
	const stay = item.startsOn && item.endsOn ? formatRange(item.startsOn, item.endsOn) : '';
	return [item.guestName, item.listingTitle, stay, sentAt && `sent ${sentAt}`]
		.filter(Boolean)
		.join(' · ');
}
