import { api } from '#lib/api/api.ts';
import { isRecord, readArray, readNumber, readString } from '#lib/api/json.ts';
import type { TeamEvent, TeamEventKind } from '#lib/admin/feed.ts';

const KINDS: readonly TeamEventKind[] = [
	'booking_requested',
	'payment_held',
	'payment_succeeded',
	'payment_failed',
	'booking_cancelled',
	'stay_reported',
	'review_posted',
	'listing_published',
	'listing_paused',
	'document_sent'
];

function coordinate(raw: unknown, key: string): number | null {
	const value = isRecord(raw) ? raw[key] : null;
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseEvent(raw: unknown): TeamEvent | null {
	const kind = KINDS.find((known) => known === readString(raw, 'kind'));
	if (!kind) return null;
	const lat = coordinate(raw, 'latitude');
	const lon = coordinate(raw, 'longitude');
	return {
		kind,
		at: readString(raw, 'at'),
		refId: readString(raw, 'ref_id'),
		listingId: readString(raw, 'listing_id'),
		listingTitle: readString(raw, 'listing_title'),
		city: readString(raw, 'city'),
		spot: lat !== null && lon !== null ? { lat, lon } : null,
		amountCents: readNumber(raw, 'amount_cents'),
		currency: readString(raw, 'currency'),
		guestAccountId: readString(raw, 'guest_account_id'),
		detail: readString(raw, 'detail')
	};
}

export async function loadTeamEvents(since?: string): Promise<TeamEvent[]> {
	const query = since ? `?since=${encodeURIComponent(since)}` : '';
	const json = await api(`/api/v1/admin/events${query}`);
	return readArray(json, 'events')
		.map(parseEvent)
		.filter((event): event is TeamEvent => event !== null);
}
