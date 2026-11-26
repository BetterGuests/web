import type { Coordinates } from '#lib/admin/countryCentroids.ts';
import type { MapMember, MemberEvent } from '#lib/admin/userMap.ts';

export type TeamEventKind =
	| 'booking_requested'
	| 'payment_held'
	| 'payment_succeeded'
	| 'payment_failed'
	| 'booking_cancelled'
	| 'stay_reported'
	| 'review_posted'
	| 'listing_published'
	| 'listing_paused'
	| 'document_sent';

export interface TeamEvent {
	readonly kind: TeamEventKind;
	readonly at: string;
	readonly refId: string;
	readonly listingId: string;
	readonly listingTitle: string;
	readonly city: string;
	readonly spot: Coordinates | null;
	readonly amountCents: number;
	readonly currency: string;
	readonly guestAccountId: string;
	readonly detail: string;
}

export type FeedKind = TeamEventKind | 'joined' | 'signed_in';
export type FeedCategory = 'members' | 'bookings' | 'payments' | 'reviews' | 'listings' | 'reports';
export type FeedTone = 'member' | 'booking' | 'money' | 'alert' | 'listing';

export interface FeedEvent {
	readonly id: string;
	readonly kind: FeedKind;
	readonly at: string;
	readonly label: string;
	readonly subject: string;
	readonly place: string;
	readonly detail: string;
	readonly spot: Coordinates | null;
	readonly from: Coordinates | null;
	readonly placeKey: string | null;
}

interface KindInfo {
	readonly label: string;
	readonly category: FeedCategory;
	readonly tone: FeedTone;
	readonly firework: boolean;
}

export const KIND_INFO: Record<FeedKind, KindInfo> = {
	joined: { label: 'Joined', category: 'members', tone: 'member', firework: true },
	signed_in: { label: 'Signed in', category: 'members', tone: 'member', firework: false },
	booking_requested: {
		label: 'Booking request',
		category: 'bookings',
		tone: 'booking',
		firework: false
	},
	booking_cancelled: { label: 'Cancelled', category: 'bookings', tone: 'alert', firework: false },
	payment_held: { label: 'Card held', category: 'payments', tone: 'money', firework: false },
	payment_succeeded: { label: 'Payment', category: 'payments', tone: 'money', firework: true },
	payment_failed: { label: 'Payment failed', category: 'payments', tone: 'alert', firework: false },
	review_posted: { label: 'Review', category: 'reviews', tone: 'listing', firework: false },
	listing_published: {
		label: 'Listing live',
		category: 'listings',
		tone: 'listing',
		firework: true
	},
	listing_paused: { label: 'Listing paused', category: 'listings', tone: 'alert', firework: false },
	document_sent: { label: 'Document sent', category: 'listings', tone: 'listing', firework: false },
	stay_reported: { label: 'Stay report', category: 'reports', tone: 'alert', firework: false }
};

export const FEED_FILTERS: readonly { value: 'all' | FeedCategory; label: string }[] = [
	{ value: 'all', label: 'All events' },
	{ value: 'members', label: 'Members' },
	{ value: 'bookings', label: 'Bookings' },
	{ value: 'payments', label: 'Payments' },
	{ value: 'reviews', label: 'Reviews' },
	{ value: 'listings', label: 'Listings' },
	{ value: 'reports', label: 'Reports' }
];

const DOCUMENT_LABELS: Record<string, string> = {
	utility_bill: 'Utility bill',
	deed: 'Deed',
	lease: 'Lease',
	property_tax_bill: 'Property tax bill'
};

function money(cents: number, currency: string): string {
	if (!cents) return '';
	return new Intl.NumberFormat('en-US', {
		style: 'currency',
		currency: (currency || 'usd').toUpperCase()
	}).format(cents / 100);
}

function teamDetail(event: TeamEvent): string {
	switch (event.kind) {
		case 'booking_cancelled':
			return [money(event.amountCents, event.currency), `by ${event.detail}`]
				.filter(Boolean)
				.join(' · ');
		case 'review_posted':
			return `${event.detail} stars`;
		case 'document_sent':
			return DOCUMENT_LABELS[event.detail] ?? event.detail;
		case 'listing_paused':
			return event.detail;
		default:
			return money(event.amountCents, event.currency);
	}
}

export interface MemberPlaces {
	readonly spotOf: (member: MapMember) => Coordinates | null;
	readonly keyOf: (member: MapMember) => string | null;
	readonly placeOf: (member: MapMember) => string;
}

export function mergeFeed(
	team: readonly TeamEvent[],
	clerk: readonly MemberEvent[],
	members: readonly MapMember[],
	places: MemberPlaces
): FeedEvent[] {
	const byAccount = new Map(members.map((member) => [member.accountId, member]));
	const byClerkId = new Map(members.map((member) => [member.id, member]));
	const fromTeam = team.map((event): FeedEvent => {
		const guest = event.guestAccountId ? byAccount.get(event.guestAccountId) : undefined;
		return {
			id: `${event.kind}:${event.refId}`,
			kind: event.kind,
			at: event.at,
			label: KIND_INFO[event.kind].label,
			subject: event.listingTitle || 'A listing',
			place: event.city,
			detail: teamDetail(event),
			spot: event.spot,
			from: guest ? places.spotOf(guest) : null,
			placeKey: null
		};
	});
	const fromClerk = clerk.map((event): FeedEvent => {
		const member = byClerkId.get(event.memberId);
		return {
			id: `${event.kind}:${event.memberId}:${event.at}`,
			kind: event.kind,
			at: event.at,
			label: KIND_INFO[event.kind].label,
			subject: event.name || 'A member',
			place: member
				? places.placeOf(member)
				: [event.city, event.country].filter(Boolean).join(', '),
			detail: [event.device, event.browser].filter(Boolean).join(' · '),
			spot: member ? places.spotOf(member) : null,
			from: null,
			placeKey: member ? places.keyOf(member) : null
		};
	});
	return [...fromTeam, ...fromClerk].sort(
		(a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id)
	);
}

export function inCategory(event: FeedEvent, filter: 'all' | FeedCategory): boolean {
	return filter === 'all' || KIND_INFO[event.kind].category === filter;
}

export function newestTeamTime(events: readonly TeamEvent[]): string | undefined {
	return events.reduce<string | undefined>(
		(newest, event) => (!newest || event.at > newest ? event.at : newest),
		undefined
	);
}

export function freshEvents(
	known: readonly TeamEvent[],
	incoming: readonly TeamEvent[]
): TeamEvent[] {
	const seen = new Set(known.map((event) => `${event.kind}:${event.refId}`));
	return incoming.filter((event) => !seen.has(`${event.kind}:${event.refId}`));
}
