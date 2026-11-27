import { api } from '#lib/api/api.ts';
import { readArray, readBoolean, readNumber, readString } from '#lib/api/json.ts';

export interface BlockedPayout {
	readonly bookingId: string;
	readonly listingTitle: string;
	readonly hostName: string;
	readonly endsOn: string;
	readonly payoutCents: number;
	readonly cashbackCents: number;
	readonly currency: string;
	readonly reason: string;
	readonly canRetry: boolean;
}

export async function listBlockedPayouts(): Promise<BlockedPayout[]> {
	return readArray(await api('/api/v1/admin/settlements/blocked'), 'settlements').map((raw) => ({
		bookingId: readString(raw, 'booking_id'),
		listingTitle: readString(raw, 'listing_title'),
		hostName: readString(raw, 'host_name', 'Host'),
		endsOn: readString(raw, 'ends_on'),
		payoutCents: readNumber(raw, 'payout_cents'),
		cashbackCents: readNumber(raw, 'cashback_cents'),
		currency: readString(raw, 'currency', 'usd'),
		reason: readString(raw, 'reason'),
		canRetry: readBoolean(raw, 'can_retry')
	}));
}

export async function retryBlockedPayout(bookingId: string): Promise<void> {
	await api(`/api/v1/admin/settlements/${encodeURIComponent(bookingId)}/retry`, {
		method: 'POST'
	});
}
