import type { PaymentDispute } from '#lib/admin/disputes.ts';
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

export interface FailedRefund {
	readonly id: string;
	readonly listingTitle: string;
	readonly guestName: string;
	readonly amountCents: number;
	readonly currency: string;
	readonly failedAt: string;
	readonly canResolve: boolean;
}

export async function listFailedRefunds(): Promise<FailedRefund[]> {
	return readArray(await api('/api/v1/admin/failed-refunds'), 'refunds').map((raw) => ({
		id: readString(raw, 'id'),
		listingTitle: readString(raw, 'listing_title'),
		guestName: readString(raw, 'guest_name') || 'Guest',
		amountCents: readNumber(raw, 'amount_cents'),
		currency: readString(raw, 'currency', 'usd'),
		failedAt: readString(raw, 'failed_at'),
		canResolve: readBoolean(raw, 'can_resolve')
	}));
}

export async function resolveFailedRefund(refundId: string, note: string): Promise<void> {
	await api(`/api/v1/admin/failed-refunds/${encodeURIComponent(refundId)}/resolution`, {
		method: 'POST',
		body: { note }
	});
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

export async function listPaymentDisputes(): Promise<PaymentDispute[]> {
	return readArray(await api('/api/v1/admin/payment-disputes'), 'disputes').map((raw) => ({
		id: readString(raw, 'id'),
		listingTitle: readString(raw, 'listing_title'),
		hostName: readString(raw, 'host_name', 'Host'),
		status: readString(raw, 'status'),
		reason: readString(raw, 'reason'),
		amountCents: readNumber(raw, 'amount_cents'),
		currency: readString(raw, 'currency', 'usd'),
		paidOutCents: readNumber(raw, 'paid_out_cents'),
		reversibleCents: readNumber(raw, 'reversible_cents'),
		reversedCents: readNumber(raw, 'reversed_cents'),
		canReverse: readBoolean(raw, 'can_reverse')
	}));
}

export async function reversePayout(disputeId: string): Promise<void> {
	await api(`/api/v1/admin/payment-disputes/${encodeURIComponent(disputeId)}/reversal`, {
		method: 'POST'
	});
}

export async function retryBlockedPayout(bookingId: string): Promise<void> {
	await api(`/api/v1/admin/settlements/${encodeURIComponent(bookingId)}/retry`, {
		method: 'POST'
	});
}
